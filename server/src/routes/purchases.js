import express from 'express';
import { ObjectId } from 'mongodb';
import { requireAuth } from '../auth.js';
import { getClient, getDatabase } from '../db.js';

const router = express.Router();
router.use(requireAuth);

function objectId(value) {
  return ObjectId.isValid(value) ? new ObjectId(value) : null;
}

function money(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function serialize(purchase) {
  return {
    id: purchase._id.toString(),
    purchaseNumber: purchase.purchaseNumber,
    supplierId: purchase.supplierId.toString(),
    supplierName: purchase.supplierName,
    items: purchase.items.map((item) => ({
      productId: item.productId.toString(),
      name: item.name,
      sku: item.sku || '',
      quantity: Number(item.quantity),
      unitCost: Number(item.unitCost),
      lineTotal: Number(item.lineTotal),
    })),
    total: Number(purchase.total),
    paidAmount: Number(purchase.paidAmount),
    balanceDue: Number(purchase.balanceDue),
    paymentStatus: purchase.paymentStatus,
    paymentMethod: purchase.paymentMethod,
    note: purchase.note || '',
    date: purchase.date,
    createdAt: purchase.createdAt,
  };
}

function validate(body) {
  const supplierId = objectId(body.supplierId);
  if (!supplierId) throw new Error('INVALID_SUPPLIER');
  if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 50) throw new Error('INVALID_ITEMS');
  const items = body.items.map((item) => {
    const productId = objectId(item.productId);
    const quantity = Number(item.quantity);
    const unitCost = money(item.unitCost);
    if (!productId || !Number.isInteger(quantity) || quantity <= 0 || unitCost < 0) throw new Error('INVALID_ITEMS');
    return { productId, quantity, unitCost };
  });
  const paidAmount = money(body.paidAmount);
  if (paidAmount < 0) throw new Error('INVALID_PAYMENT');
  const date = body.date ? new Date(body.date) : new Date();
  if (Number.isNaN(date.getTime())) throw new Error('INVALID_DATE');
  return {
    supplierId,
    items,
    paidAmount,
    date,
    paymentMethod: String(body.paymentMethod || 'Cash').slice(0, 40),
    note: String(body.note || '').trim().slice(0, 300),
  };
}

router.get('/', async (request, response, next) => {
  try {
    const purchases = await getDatabase().collection('purchases')
      .find({ userId: request.user._id })
      .sort({ date: -1 })
      .limit(1000)
      .toArray();
    response.json({ purchases: purchases.map(serialize) });
  } catch (error) {
    next(error);
  }
});

router.post('/', async (request, response, next) => {
  const session = getClient().startSession();
  try {
    const validated = validate(request.body);
    let createdPurchase;
    await session.withTransaction(async () => {
      const database = getDatabase();
      const supplier = await database.collection('suppliers').findOne(
        { _id: validated.supplierId, userId: request.user._id },
        { session },
      );
      if (!supplier) throw new Error('SUPPLIER_NOT_FOUND');
      const ids = validated.items.map((item) => item.productId);
      const products = await database.collection('products')
        .find({ _id: { $in: ids }, userId: request.user._id }, { session })
        .toArray();
      if (products.length !== new Set(ids.map(String)).size) throw new Error('PRODUCT_NOT_FOUND');
      const productMap = new Map(products.map((product) => [product._id.toString(), product]));
      const items = validated.items.map((item) => {
        const product = productMap.get(item.productId.toString());
        return {
          productId: product._id,
          name: product.name,
          sku: product.sku || '',
          quantity: item.quantity,
          unitCost: item.unitCost,
          lineTotal: money(item.quantity * item.unitCost),
        };
      });
      const total = money(items.reduce((sum, item) => sum + item.lineTotal, 0));
      if (total <= 0 || validated.paidAmount > total) throw new Error('INVALID_PAYMENT');
      const paidAmount = validated.paidAmount;
      const balanceDue = money(total - paidAmount);
      const paymentStatus = balanceDue === 0 ? 'Paid' : paidAmount > 0 ? 'Partial' : 'Pending';
      const now = new Date();
      for (const item of items) {
        await database.collection('products').updateOne(
          { _id: item.productId, userId: request.user._id },
          { $inc: { stockQuantity: item.quantity }, $set: { costPrice: item.unitCost, updatedAt: now } },
          { session },
        );
      }
      const counter = await database.collection('counters').findOneAndUpdate(
        { _id: `purchase:${request.user._id.toString()}` },
        { $inc: { sequence: 1 } },
        { upsert: true, returnDocument: 'after', session },
      );
      const purchase = {
        userId: request.user._id,
        purchaseNumber: `PUR-${String(counter.sequence).padStart(5, '0')}`,
        supplierId: supplier._id,
        supplierName: supplier.name,
        items,
        total,
        paidAmount,
        balanceDue,
        paymentStatus,
        paymentMethod: validated.paymentMethod,
        note: validated.note,
        date: validated.date,
        createdAt: now,
        updatedAt: now,
      };
      const result = await database.collection('purchases').insertOne(purchase, { session });
      createdPurchase = { ...purchase, _id: result.insertedId };
      await database.collection('suppliers').updateOne(
        { _id: supplier._id, userId: request.user._id },
        {
          $inc: { totalPurchased: total, purchaseCount: 1, balanceDue },
          $set: { updatedAt: now },
        },
        { session },
      );
      if (paidAmount > 0) {
        await database.collection('transactions').insertOne({
          userId: request.user._id,
          type: 'expense',
          amount: paidAmount,
          method: null,
          category: 'Stock',
          note: `${purchase.purchaseNumber} · ${supplier.name}`,
          date: validated.date,
          source: 'purchase',
          purchaseId: result.insertedId,
          createdAt: now,
          updatedAt: now,
        }, { session });
      }
    });
    response.status(201).json({ purchase: serialize(createdPurchase) });
  } catch (error) {
    if (error.message === 'SUPPLIER_NOT_FOUND') return response.status(404).json({ error: 'Supplier not found.' });
    if (error.message === 'PRODUCT_NOT_FOUND') return response.status(404).json({ error: 'A selected product no longer exists.' });
    if (String(error.message).startsWith('INVALID_')) return response.status(400).json({ error: 'Enter valid purchase details.' });
    next(error);
  } finally {
    await session.endSession();
  }
});

router.delete('/:id', async (request, response, next) => {
  const session = getClient().startSession();
  try {
    const _id = objectId(request.params.id);
    if (!_id) return response.status(404).json({ error: 'Purchase not found.' });
    let found = false;
    await session.withTransaction(async () => {
      const database = getDatabase();
      const purchase = await database.collection('purchases').findOne(
        { _id, userId: request.user._id },
        { session },
      );
      if (!purchase) return;
      found = true;
      for (const item of purchase.items) {
        const product = await database.collection('products').findOne(
          { _id: item.productId, userId: request.user._id },
          { session },
        );
        if (!product || Number(product.stockQuantity) < Number(item.quantity)) throw new Error(`STOCK_USED:${item.name}`);
      }
      const now = new Date();
      for (const item of purchase.items) {
        await database.collection('products').updateOne(
          { _id: item.productId, userId: request.user._id },
          { $inc: { stockQuantity: -Number(item.quantity) }, $set: { updatedAt: now } },
          { session },
        );
      }
      await database.collection('suppliers').updateOne(
        { _id: purchase.supplierId, userId: request.user._id },
        {
          $inc: { totalPurchased: -Number(purchase.total), purchaseCount: -1, balanceDue: -Number(purchase.balanceDue) },
          $set: { updatedAt: now },
        },
        { session },
      );
      await database.collection('transactions').deleteMany(
        { userId: request.user._id, purchaseId: purchase._id },
        { session },
      );
      await database.collection('purchases').deleteOne({ _id: purchase._id }, { session });
    });
    if (!found) return response.status(404).json({ error: 'Purchase not found.' });
    response.status(204).end();
  } catch (error) {
    if (String(error.message).startsWith('STOCK_USED:')) {
      return response.status(409).json({ error: `Cannot cancel because ${String(error.message).split(':').slice(1).join(':')} stock has already been used.` });
    }
    next(error);
  } finally {
    await session.endSession();
  }
});

export default router;
