import express from 'express';
import { ObjectId } from 'mongodb';
import { requireAuth } from '../auth.js';
import { getDatabase } from '../db.js';

const router = express.Router();
router.use(requireAuth);

function objectId(value) {
  return ObjectId.isValid(value) ? new ObjectId(value) : null;
}

function cleanText(value, maxLength) {
  return String(value || '').trim().slice(0, maxLength);
}

function nonNegativeNumber(value, field) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) throw new Error(`INVALID_${field}`);
  return Math.round(number * 100) / 100;
}

function nonNegativeInteger(value, field) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < 0) throw new Error(`INVALID_${field}`);
  return number;
}

function payloadFrom(body, partial = false) {
  const payload = {};
  if (!partial || body.name !== undefined) {
    const name = cleanText(body.name, 120);
    if (!name) throw new Error('INVALID_NAME');
    payload.name = name;
  }
  if (!partial || body.sku !== undefined) {
    const sku = cleanText(body.sku, 40).toUpperCase();
    payload.sku = sku;
    payload.skuNormalized = sku || undefined;
  }
  if (!partial || body.category !== undefined) payload.category = cleanText(body.category, 60) || 'General';
  if (!partial || body.costPrice !== undefined) payload.costPrice = nonNegativeNumber(body.costPrice, 'COST');
  if (!partial || body.sellingPrice !== undefined) {
    const sellingPrice = nonNegativeNumber(body.sellingPrice, 'PRICE');
    if (sellingPrice <= 0) throw new Error('INVALID_PRICE');
    payload.sellingPrice = sellingPrice;
  }
  if (!partial || body.stockQuantity !== undefined) payload.stockQuantity = nonNegativeInteger(body.stockQuantity, 'STOCK');
  if (!partial || body.lowStockThreshold !== undefined) payload.lowStockThreshold = nonNegativeInteger(body.lowStockThreshold, 'THRESHOLD');
  return payload;
}

function serialize(product) {
  const stockQuantity = Number(product.stockQuantity) || 0;
  const lowStockThreshold = Number(product.lowStockThreshold) || 0;
  return {
    id: product._id.toString(),
    name: product.name,
    sku: product.sku || '',
    category: product.category || 'General',
    costPrice: Number(product.costPrice) || 0,
    sellingPrice: Number(product.sellingPrice) || 0,
    stockQuantity,
    lowStockThreshold,
    lowStock: stockQuantity <= lowStockThreshold,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
  };
}

router.get('/', async (request, response, next) => {
  try {
    const products = await getDatabase().collection('products')
      .find({ userId: request.user._id })
      .sort({ name: 1 })
      .limit(5000)
      .toArray();
    response.json({ products: products.map(serialize) });
  } catch (error) {
    next(error);
  }
});

router.post('/', async (request, response, next) => {
  try {
    const now = new Date();
    const product = {
      ...payloadFrom(request.body),
      userId: request.user._id,
      createdAt: now,
      updatedAt: now,
    };
    if (!product.skuNormalized) delete product.skuNormalized;
    const result = await getDatabase().collection('products').insertOne(product);
    response.status(201).json({ product: serialize({ ...product, _id: result.insertedId }) });
  } catch (error) {
    if (error?.code === 11000) return response.status(409).json({ error: 'This SKU already exists.' });
    if (String(error.message).startsWith('INVALID_')) return response.status(400).json({ error: 'Enter valid product details.' });
    next(error);
  }
});

router.patch('/:id', async (request, response, next) => {
  try {
    const _id = objectId(request.params.id);
    if (!_id) return response.status(404).json({ error: 'Product not found.' });
    const updates = { ...payloadFrom(request.body, true), updatedAt: new Date() };
    const unset = updates.skuNormalized === undefined && updates.sku === '' ? { skuNormalized: '' } : undefined;
    if (updates.skuNormalized === undefined) delete updates.skuNormalized;
    const result = await getDatabase().collection('products').findOneAndUpdate(
      { _id, userId: request.user._id },
      { $set: updates, ...(unset ? { $unset: unset } : {}) },
      { returnDocument: 'after' },
    );
    if (!result) return response.status(404).json({ error: 'Product not found.' });
    response.json({ product: serialize(result) });
  } catch (error) {
    if (error?.code === 11000) return response.status(409).json({ error: 'This SKU already exists.' });
    if (String(error.message).startsWith('INVALID_')) return response.status(400).json({ error: 'Enter valid product details.' });
    next(error);
  }
});

router.delete('/:id', async (request, response, next) => {
  try {
    const _id = objectId(request.params.id);
    if (!_id) return response.status(404).json({ error: 'Product not found.' });
    const result = await getDatabase().collection('products').deleteOne({ _id, userId: request.user._id });
    if (!result.deletedCount) return response.status(404).json({ error: 'Product not found.' });
    response.status(204).end();
  } catch (error) {
    next(error);
  }
});

export default router;
