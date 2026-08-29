import express from 'express';
import { ObjectId } from 'mongodb';
import { requireAuth } from '../auth.js';
import { getClient, getDatabase } from '../db.js';

const router = express.Router();
router.use(requireAuth);

function objectId(value) {
  return ObjectId.isValid(value) ? new ObjectId(value) : null;
}

function clean(value, length) {
  return String(value || '').trim().slice(0, length);
}

function money(value) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) throw new Error('INVALID_AMOUNT');
  return Math.round(number * 100) / 100;
}

function payloadFrom(body, partial = false) {
  const payload = {};
  if (!partial || body.name !== undefined) {
    const name = clean(body.name, 120);
    if (!name) throw new Error('INVALID_NAME');
    payload.name = name;
  }
  if (!partial || body.phone !== undefined) payload.phone = clean(body.phone, 30);
  if (!partial || body.email !== undefined) payload.email = clean(body.email, 160).toLowerCase();
  if (!partial || body.address !== undefined) payload.address = clean(body.address, 300);
  if (!partial || body.gstNumber !== undefined) payload.gstNumber = clean(body.gstNumber, 30).toUpperCase();
  if (!partial || body.note !== undefined) payload.note = clean(body.note, 300);
  return payload;
}

function serialize(supplier) {
  return {
    id: supplier._id.toString(),
    name: supplier.name,
    phone: supplier.phone || '',
    email: supplier.email || '',
    address: supplier.address || '',
    gstNumber: supplier.gstNumber || '',
    note: supplier.note || '',
    balanceDue: Number(supplier.balanceDue) || 0,
    totalPurchased: Number(supplier.totalPurchased) || 0,
    purchaseCount: Number(supplier.purchaseCount) || 0,
    createdAt: supplier.createdAt,
    updatedAt: supplier.updatedAt,
  };
}

router.get('/', async (request, response, next) => {
  try {
    const suppliers = await getDatabase().collection('suppliers')
      .find({ userId: request.user._id })
      .sort({ name: 1 })
      .limit(5000)
      .toArray();
    response.json({ suppliers: suppliers.map(serialize) });
  } catch (error) {
    next(error);
  }
});

router.post('/', async (request, response, next) => {
  try {
    const now = new Date();
    const supplier = {
      ...payloadFrom(request.body),
      userId: request.user._id,
      balanceDue: request.body.openingBalance === undefined ? 0 : money(request.body.openingBalance),
      totalPurchased: 0,
      purchaseCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    const result = await getDatabase().collection('suppliers').insertOne(supplier);
    response.status(201).json({ supplier: serialize({ ...supplier, _id: result.insertedId }) });
  } catch (error) {
    if (String(error.message).startsWith('INVALID_')) return response.status(400).json({ error: 'Enter valid supplier details.' });
    next(error);
  }
});

router.patch('/:id', async (request, response, next) => {
  try {
    const _id = objectId(request.params.id);
    if (!_id) return response.status(404).json({ error: 'Supplier not found.' });
    const result = await getDatabase().collection('suppliers').findOneAndUpdate(
      { _id, userId: request.user._id },
      { $set: { ...payloadFrom(request.body, true), updatedAt: new Date() } },
      { returnDocument: 'after' },
    );
    if (!result) return response.status(404).json({ error: 'Supplier not found.' });
    response.json({ supplier: serialize(result) });
  } catch (error) {
    if (String(error.message).startsWith('INVALID_')) return response.status(400).json({ error: 'Enter valid supplier details.' });
    next(error);
  }
});

router.post('/:id/payment', async (request, response, next) => {
  const session = getClient().startSession();
  try {
    const _id = objectId(request.params.id);
    if (!_id) return response.status(404).json({ error: 'Supplier not found.' });
    const amount = money(request.body.amount);
    if (amount <= 0) return response.status(400).json({ error: 'Enter a valid payment amount.' });
    const date = request.body.date ? new Date(request.body.date) : new Date();
    if (Number.isNaN(date.getTime())) return response.status(400).json({ error: 'Enter a valid date.' });
    let updatedSupplier;
    await session.withTransaction(async () => {
      const database = getDatabase();
      const supplier = await database.collection('suppliers').findOne({ _id, userId: request.user._id }, { session });
      if (!supplier) throw new Error('SUPPLIER_NOT_FOUND');
      if (amount > (Number(supplier.balanceDue) || 0)) throw new Error('PAYMENT_TOO_HIGH');
      const now = new Date();
      await database.collection('supplierPayments').insertOne({
        userId: request.user._id,
        supplierId: _id,
        amount,
        method: clean(request.body.method, 40) || 'Cash',
        note: clean(request.body.note, 300),
        date,
        createdAt: now,
      }, { session });
      updatedSupplier = await database.collection('suppliers').findOneAndUpdate(
        { _id, userId: request.user._id },
        { $inc: { balanceDue: -amount }, $set: { updatedAt: now } },
        { returnDocument: 'after', session },
      );
      await database.collection('transactions').insertOne({
        userId: request.user._id,
        type: 'expense',
        amount,
        method: null,
        category: 'Stock',
        note: `Supplier payment · ${supplier.name}`,
        date,
        source: 'supplier_payment',
        supplierId: _id,
        createdAt: now,
        updatedAt: now,
      }, { session });
    });
    response.json({ supplier: serialize(updatedSupplier) });
  } catch (error) {
    if (error.message === 'SUPPLIER_NOT_FOUND') return response.status(404).json({ error: 'Supplier not found.' });
    if (error.message === 'PAYMENT_TOO_HIGH') return response.status(409).json({ error: 'Payment cannot exceed the pending balance.' });
    if (String(error.message).startsWith('INVALID_')) return response.status(400).json({ error: 'Enter a valid payment amount.' });
    next(error);
  } finally {
    await session.endSession();
  }
});

router.delete('/:id', async (request, response, next) => {
  try {
    const _id = objectId(request.params.id);
    if (!_id) return response.status(404).json({ error: 'Supplier not found.' });
    const supplier = await getDatabase().collection('suppliers').findOne({ _id, userId: request.user._id });
    if (!supplier) return response.status(404).json({ error: 'Supplier not found.' });
    if ((Number(supplier.balanceDue) || 0) > 0) return response.status(409).json({ error: 'Clear the supplier balance before deleting.' });
    await getDatabase().collection('suppliers').deleteOne({ _id, userId: request.user._id });
    response.status(204).end();
  } catch (error) {
    next(error);
  }
});

export default router;
