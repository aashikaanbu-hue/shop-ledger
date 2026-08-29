import express from 'express';
import { ObjectId } from 'mongodb';
import { requireAuth } from '../auth.js';
import { getDatabase } from '../db.js';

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
  if (!partial || body.note !== undefined) payload.note = clean(body.note, 300);
  return payload;
}

function serialize(customer) {
  return {
    id: customer._id.toString(),
    name: customer.name,
    phone: customer.phone || '',
    email: customer.email || '',
    address: customer.address || '',
    note: customer.note || '',
    balanceDue: Number(customer.balanceDue) || 0,
    totalPurchases: Number(customer.totalPurchases) || 0,
    invoiceCount: Number(customer.invoiceCount) || 0,
    createdAt: customer.createdAt,
    updatedAt: customer.updatedAt,
  };
}

router.get('/', async (request, response, next) => {
  try {
    const customers = await getDatabase().collection('customers')
      .find({ userId: request.user._id })
      .sort({ name: 1 })
      .limit(5000)
      .toArray();
    response.json({ customers: customers.map(serialize) });
  } catch (error) {
    next(error);
  }
});

router.post('/', async (request, response, next) => {
  try {
    const now = new Date();
    const customer = {
      ...payloadFrom(request.body),
      userId: request.user._id,
      balanceDue: request.body.openingBalance === undefined ? 0 : money(request.body.openingBalance),
      totalPurchases: 0,
      invoiceCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    const result = await getDatabase().collection('customers').insertOne(customer);
    response.status(201).json({ customer: serialize({ ...customer, _id: result.insertedId }) });
  } catch (error) {
    if (String(error.message).startsWith('INVALID_')) return response.status(400).json({ error: 'Enter valid customer details.' });
    next(error);
  }
});

router.patch('/:id', async (request, response, next) => {
  try {
    const _id = objectId(request.params.id);
    if (!_id) return response.status(404).json({ error: 'Customer not found.' });
    const result = await getDatabase().collection('customers').findOneAndUpdate(
      { _id, userId: request.user._id },
      { $set: { ...payloadFrom(request.body, true), updatedAt: new Date() } },
      { returnDocument: 'after' },
    );
    if (!result) return response.status(404).json({ error: 'Customer not found.' });
    response.json({ customer: serialize(result) });
  } catch (error) {
    if (String(error.message).startsWith('INVALID_')) return response.status(400).json({ error: 'Enter valid customer details.' });
    next(error);
  }
});

router.post('/:id/payment', async (request, response, next) => {
  try {
    const _id = objectId(request.params.id);
    if (!_id) return response.status(404).json({ error: 'Customer not found.' });
    const amount = money(request.body.amount);
    if (amount <= 0) return response.status(400).json({ error: 'Enter a valid payment amount.' });
    const customer = await getDatabase().collection('customers').findOne({ _id, userId: request.user._id });
    if (!customer) return response.status(404).json({ error: 'Customer not found.' });
    if (amount > (Number(customer.balanceDue) || 0)) return response.status(409).json({ error: 'Payment cannot exceed the pending balance.' });
    const date = request.body.date ? new Date(request.body.date) : new Date();
    if (Number.isNaN(date.getTime())) return response.status(400).json({ error: 'Enter a valid date.' });
    await getDatabase().collection('customerPayments').insertOne({
      userId: request.user._id,
      customerId: _id,
      amount,
      method: clean(request.body.method, 40) || 'Cash',
      note: clean(request.body.note, 300),
      date,
      createdAt: new Date(),
    });
    const updated = await getDatabase().collection('customers').findOneAndUpdate(
      { _id, userId: request.user._id },
      { $inc: { balanceDue: -amount }, $set: { updatedAt: new Date() } },
      { returnDocument: 'after' },
    );
    response.json({ customer: serialize(updated) });
  } catch (error) {
    if (String(error.message).startsWith('INVALID_')) return response.status(400).json({ error: 'Enter a valid payment amount.' });
    next(error);
  }
});

router.delete('/:id', async (request, response, next) => {
  try {
    const _id = objectId(request.params.id);
    if (!_id) return response.status(404).json({ error: 'Customer not found.' });
    const customer = await getDatabase().collection('customers').findOne({ _id, userId: request.user._id });
    if (!customer) return response.status(404).json({ error: 'Customer not found.' });
    if ((Number(customer.balanceDue) || 0) > 0) return response.status(409).json({ error: 'Clear the customer balance before deleting.' });
    await getDatabase().collection('customers').deleteOne({ _id, userId: request.user._id });
    response.status(204).end();
  } catch (error) {
    next(error);
  }
});

export default router;
