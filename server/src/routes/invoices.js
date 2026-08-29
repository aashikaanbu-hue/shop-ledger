import express from 'express';
import { ObjectId } from 'mongodb';
import { requireAuth } from '../auth.js';
import { getClient, getDatabase } from '../db.js';

const router = express.Router();
router.use(requireAuth);
const PAYMENT_METHODS = new Set(['Cash', 'UPI', 'Card', 'Credit']);

function objectId(value) {
  return ObjectId.isValid(value) ? new ObjectId(value) : null;
}

function money(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function shopSnapshot(profile) {
  return {
    shopName: profile?.shopName || 'Shop Ledger',
    ownerName: profile?.ownerName || '',
    address: profile?.address || '',
    phone: profile?.phone || '',
    email: profile?.email || '',
    gstin: profile?.gstin || '',
    invoiceFooter: profile?.invoiceFooter || 'Thank you for your business.',
  };
}

function serialize(invoice) {
  return {
    id: invoice._id.toString(),
    invoiceNumber: invoice.invoiceNumber,
    customerId: invoice.customerId?.toString() || '',
    customerName: invoice.customerName || 'Walk-in customer',
    customerPhone: invoice.customerPhone || '',
    items: invoice.items.map((item) => ({
      productId: item.productId.toString(),
      name: item.name,
      sku: item.sku || '',
      quantity: item.quantity,
      unitPrice: Number(item.unitPrice),
      lineTotal: Number(item.lineTotal),
    })),
    subtotal: Number(invoice.subtotal),
    discount: Number(invoice.discount),
    taxRate: Number(invoice.taxRate),
    taxAmount: Number(invoice.taxAmount),
    total: Number(invoice.total),
    grossProfit: Number(invoice.grossProfit),
    paymentMethod: invoice.paymentMethod,
    note: invoice.note || '',
    shopProfile: invoice.shopProfile || null,
    date: invoice.date,
    createdAt: invoice.createdAt,
  };
}

function validateRequest(body) {
  if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 50) {
    throw new Error('INVALID_ITEMS');
  }
  const quantities = new Map();
  body.items.forEach((item) => {
    const id = objectId(item.productId);
    const quantity = Number(item.quantity);
    if (!id || !Number.isInteger(quantity) || quantity <= 0) throw new Error('INVALID_ITEMS');
    const key = id.toString();
    quantities.set(key, (quantities.get(key) || 0) + quantity);
  });
  const paymentMethod = String(body.paymentMethod || 'Cash');
  if (!PAYMENT_METHODS.has(paymentMethod)) throw new Error('INVALID_PAYMENT');
  const discount = money(body.discount);
  const taxRate = Number(body.taxRate) || 0;
  if (discount < 0 || !Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) throw new Error('INVALID_TOTALS');
  const date = body.date ? new Date(body.date) : new Date();
  if (Number.isNaN(date.getTime())) throw new Error('INVALID_DATE');
  const customerId = body.customerId ? objectId(body.customerId) : null;
  if (body.customerId && !customerId) throw new Error('INVALID_CUSTOMER');
  return { quantities, paymentMethod, discount, taxRate, date, customerId };
}

router.get('/', async (request, response, next) => {
  try {
    const invoices = await getDatabase().collection('invoices')
      .find({ userId: request.user._id })
      .sort({ date: -1 })
      .limit(1000)
      .toArray();
    response.json({ invoices: invoices.map(serialize) });
  } catch (error) {
    next(error);
  }
});

router.post('/', async (request, response, next) => {
  const session = getClient().startSession();
  try {
    const validated = validateRequest(request.body);
    let createdInvoice;
    let createdTransaction;
    await session.withTransaction(async () => {
      const database = getDatabase();
      const shopProfile = await database.collection('shopProfiles').findOne(
        { userId: request.user._id },
        { session },
      );
      const customer = validated.customerId
        ? await database.collection('customers').findOne(
          { _id: validated.customerId, userId: request.user._id },
          { session },
        )
        : null;
      if (validated.customerId && !customer) throw new Error('CUSTOMER_NOT_FOUND');
      const productIds = [...validated.quantities.keys()].map((id) => new ObjectId(id));
      const products = await database.collection('products')
        .find({ _id: { $in: productIds }, userId: request.user._id }, { session })
        .toArray();
      if (products.length !== productIds.length) throw new Error('PRODUCT_NOT_FOUND');

      const productMap = new Map(products.map((product) => [product._id.toString(), product]));
      const items = [];
      for (const [id, quantity] of validated.quantities.entries()) {
        const product = productMap.get(id);
        if (Number(product.stockQuantity) < quantity) throw new Error(`LOW_STOCK:${product.name}`);
        items.push({
          productId: product._id,
          name: product.name,
          sku: product.sku || '',
          quantity,
          unitPrice: money(product.sellingPrice),
          costPrice: money(product.costPrice),
          lineTotal: money(product.sellingPrice * quantity),
        });
        const update = await database.collection('products').updateOne(
          { _id: product._id, userId: request.user._id, stockQuantity: { $gte: quantity } },
          { $inc: { stockQuantity: -quantity }, $set: { updatedAt: new Date() } },
          { session },
        );
        if (!update.modifiedCount) throw new Error(`LOW_STOCK:${product.name}`);
      }

      const subtotal = money(items.reduce((sum, item) => sum + item.lineTotal, 0));
      const discount = Math.min(validated.discount, subtotal);
      const taxable = money(subtotal - discount);
      const taxAmount = money(taxable * validated.taxRate / 100);
      const total = money(taxable + taxAmount);
      const costTotal = money(items.reduce((sum, item) => sum + item.costPrice * item.quantity, 0));
      const grossProfit = money(taxable - costTotal);
      const counter = await database.collection('counters').findOneAndUpdate(
        { _id: `invoice:${request.user._id.toString()}` },
        { $inc: { sequence: 1 } },
        { upsert: true, returnDocument: 'after', session },
      );
      const invoicePrefix = shopProfile?.invoicePrefix || 'INV';
      const invoiceNumber = `${invoicePrefix}-${String(counter.sequence).padStart(5, '0')}`;
      const now = new Date();
      const invoice = {
        userId: request.user._id,
        invoiceNumber,
        customerId: customer?._id || null,
        customerName: customer?.name || String(request.body.customerName || '').trim().slice(0, 120) || 'Walk-in customer',
        customerPhone: customer?.phone || String(request.body.customerPhone || '').trim().slice(0, 30),
        items,
        subtotal,
        discount,
        taxRate: validated.taxRate,
        taxAmount,
        total,
        costTotal,
        grossProfit,
        paymentMethod: validated.paymentMethod,
        note: String(request.body.note || '').trim().slice(0, 300),
        shopProfile: shopSnapshot(shopProfile),
        date: validated.date,
        createdAt: now,
        updatedAt: now,
      };
      const invoiceResult = await database.collection('invoices').insertOne(invoice, { session });
      createdInvoice = { ...invoice, _id: invoiceResult.insertedId };
      if (customer) {
        await database.collection('customers').updateOne(
          { _id: customer._id, userId: request.user._id },
          {
            $inc: {
              totalPurchases: total,
              invoiceCount: 1,
              ...(validated.paymentMethod === 'Credit' ? { balanceDue: total } : {}),
            },
            $set: { updatedAt: now },
          },
          { session },
        );
      }
      const transaction = {
        userId: request.user._id,
        type: 'sale',
        amount: total,
        method: validated.paymentMethod,
        category: null,
        note: `${invoiceNumber} · ${invoice.customerName}`,
        date: validated.date,
        source: 'invoice',
        invoiceId: invoiceResult.insertedId,
        createdAt: now,
        updatedAt: now,
      };
      const transactionResult = await database.collection('transactions').insertOne(transaction, { session });
      createdTransaction = { ...transaction, _id: transactionResult.insertedId };
    });
    response.status(201).json({
      invoice: serialize(createdInvoice),
      transaction: {
        id: createdTransaction._id.toString(),
        type: createdTransaction.type,
        amount: createdTransaction.amount,
        method: createdTransaction.method,
        category: null,
        note: createdTransaction.note,
        date: createdTransaction.date,
        source: 'invoice',
        invoiceId: createdTransaction.invoiceId.toString(),
      },
    });
  } catch (error) {
    if (String(error.message).startsWith('LOW_STOCK:')) {
      return response.status(409).json({ error: `Not enough stock for ${String(error.message).split(':').slice(1).join(':')}.` });
    }
    if (error.message === 'PRODUCT_NOT_FOUND') return response.status(404).json({ error: 'A selected product no longer exists.' });
    if (error.message === 'CUSTOMER_NOT_FOUND') return response.status(404).json({ error: 'The selected customer no longer exists.' });
    if (String(error.message).startsWith('INVALID_')) return response.status(400).json({ error: 'Enter valid invoice details.' });
    next(error);
  } finally {
    await session.endSession();
  }
});

router.delete('/:id', async (request, response, next) => {
  const session = getClient().startSession();
  try {
    const _id = objectId(request.params.id);
    if (!_id) return response.status(404).json({ error: 'Invoice not found.' });
    let found = false;
    await session.withTransaction(async () => {
      const database = getDatabase();
      const invoice = await database.collection('invoices').findOne(
        { _id, userId: request.user._id },
        { session },
      );
      if (!invoice) return;
      found = true;
      for (const item of invoice.items) {
        await database.collection('products').updateOne(
          { _id: item.productId, userId: request.user._id },
          { $inc: { stockQuantity: item.quantity }, $set: { updatedAt: new Date() } },
          { session },
        );
      }
      if (invoice.customerId) {
        await database.collection('customers').updateOne(
          { _id: invoice.customerId, userId: request.user._id },
          {
            $inc: {
              totalPurchases: -Number(invoice.total),
              invoiceCount: -1,
              ...(invoice.paymentMethod === 'Credit' ? { balanceDue: -Number(invoice.total) } : {}),
            },
            $set: { updatedAt: new Date() },
          },
          { session },
        );
      }
      await database.collection('transactions').deleteMany(
        { userId: request.user._id, invoiceId: invoice._id },
        { session },
      );
      await database.collection('invoices').deleteOne({ _id: invoice._id }, { session });
    });
    if (!found) return response.status(404).json({ error: 'Invoice not found.' });
    response.status(204).end();
  } catch (error) {
    next(error);
  } finally {
    await session.endSession();
  }
});

export default router;
