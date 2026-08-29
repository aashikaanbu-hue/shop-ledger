import express from 'express';
import { ObjectId } from 'mongodb';
import { requireAuth } from '../auth.js';
import { getDatabase } from '../db.js';

const router = express.Router();
router.use(requireAuth);

function serialize(transaction) {
  return {
    id: transaction._id.toString(),
    type: transaction.type,
    amount: Number(transaction.amount),
    method: transaction.method || null,
    category: transaction.category || null,
    note: transaction.note || '',
    date: transaction.date,
    source: transaction.source || 'manual',
    invoiceId: transaction.invoiceId?.toString() || null,
    purchaseId: transaction.purchaseId?.toString() || null,
  };
}

function payloadFrom(body, partial = false) {
  const payload = {};
  if (!partial || body.type !== undefined) {
    if (!['sale', 'expense'].includes(body.type)) throw new Error('INVALID_TYPE');
    payload.type = body.type;
  }
  if (!partial || body.amount !== undefined) {
    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount <= 0) throw new Error('INVALID_AMOUNT');
    payload.amount = amount;
  }
  if (body.method !== undefined) payload.method = body.method ? String(body.method).slice(0, 40) : null;
  if (body.category !== undefined) payload.category = body.category ? String(body.category).slice(0, 40) : null;
  if (body.note !== undefined) payload.note = String(body.note || '').trim().slice(0, 300);
  if (!partial || body.date !== undefined) {
    const date = body.date ? new Date(body.date) : new Date();
    if (Number.isNaN(date.getTime())) throw new Error('INVALID_DATE');
    payload.date = date;
  }
  return payload;
}

function objectId(value) {
  if (!ObjectId.isValid(value)) return null;
  return new ObjectId(value);
}

router.get('/', async (request, response, next) => {
  try {
    const transactions = await getDatabase().collection('transactions')
      .find({ userId: request.user._id })
      .sort({ date: -1 })
      .limit(5000)
      .toArray();
    response.json({ transactions: transactions.map(serialize) });
  } catch (error) {
    next(error);
  }
});

router.post('/', async (request, response, next) => {
  try {
    const transaction = {
      ...payloadFrom(request.body),
      userId: request.user._id,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const result = await getDatabase().collection('transactions').insertOne(transaction);
    response.status(201).json({ transaction: serialize({ ...transaction, _id: result.insertedId }) });
  } catch (error) {
    if (String(error.message).startsWith('INVALID_')) {
      return response.status(400).json({ error: 'Enter valid transaction details.' });
    }
    next(error);
  }
});

router.patch('/:id', async (request, response, next) => {
  try {
    const _id = objectId(request.params.id);
    if (!_id) return response.status(404).json({ error: 'Transaction not found.' });
    const existing = await getDatabase().collection('transactions').findOne({ _id, userId: request.user._id });
    if (!existing) return response.status(404).json({ error: 'Transaction not found.' });
    if (existing.source && existing.source !== 'manual') {
      return response.status(409).json({ error: 'Manage automatic entries from their original section.' });
    }
    const updates = { ...payloadFrom(request.body, true), updatedAt: new Date() };
    const result = await getDatabase().collection('transactions').findOneAndUpdate(
      { _id, userId: request.user._id },
      { $set: updates },
      { returnDocument: 'after' },
    );
    if (!result) return response.status(404).json({ error: 'Transaction not found.' });
    response.json({ transaction: serialize(result) });
  } catch (error) {
    if (String(error.message).startsWith('INVALID_')) {
      return response.status(400).json({ error: 'Enter valid transaction details.' });
    }
    next(error);
  }
});

router.delete('/:id', async (request, response, next) => {
  try {
    const _id = objectId(request.params.id);
    if (!_id) return response.status(404).json({ error: 'Transaction not found.' });
    const existing = await getDatabase().collection('transactions').findOne({ _id, userId: request.user._id });
    if (!existing) return response.status(404).json({ error: 'Transaction not found.' });
    if (existing.source && existing.source !== 'manual') {
      return response.status(409).json({ error: 'Manage automatic entries from their original section.' });
    }
    const result = await getDatabase().collection('transactions').deleteOne({ _id, userId: request.user._id });
    if (!result.deletedCount) return response.status(404).json({ error: 'Transaction not found.' });
    response.status(204).end();
  } catch (error) {
    next(error);
  }
});

export default router;
