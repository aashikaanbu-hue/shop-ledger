import express from 'express';
import { requireAuth } from '../auth.js';
import { getDatabase } from '../db.js';

const router = express.Router();
router.use(requireAuth);

function money(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function parseRange(query) {
  const now = new Date();
  const defaultFrom = new Date(now);
  defaultFrom.setDate(defaultFrom.getDate() - 89);
  defaultFrom.setHours(0, 0, 0, 0);
  const from = query.from ? new Date(`${query.from}T00:00:00.000Z`) : defaultFrom;
  const to = query.to ? new Date(`${query.to}T23:59:59.999Z`) : new Date(now.setHours(23, 59, 59, 999));
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to) throw new Error('INVALID_RANGE');
  const maxSpan = 1000 * 60 * 60 * 24 * 731;
  if (to.getTime() - from.getTime() > maxSpan) throw new Error('RANGE_TOO_LARGE');
  return { from, to };
}

function periodKey(date, daily) {
  const value = new Date(date);
  const year = value.getUTCFullYear();
  const month = String(value.getUTCMonth() + 1).padStart(2, '0');
  if (!daily) return `${year}-${month}`;
  return `${year}-${month}-${String(value.getUTCDate()).padStart(2, '0')}`;
}

function sortedRows(map, mapper) {
  return [...map.entries()].map(([key, value]) => mapper(key, value));
}

router.get('/', async (request, response, next) => {
  try {
    const { from, to } = parseRange(request.query);
    const database = getDatabase();
    const userId = request.user._id;
    const dateMatch = { $gte: from, $lte: to };
    const [transactions, invoices, purchases, customers, suppliers, products] = await Promise.all([
      database.collection('transactions').find({ userId, date: dateMatch }).sort({ date: 1 }).limit(20000).toArray(),
      database.collection('invoices').find({ userId, date: dateMatch }).sort({ date: 1 }).limit(10000).toArray(),
      database.collection('purchases').find({ userId, date: dateMatch }).sort({ date: 1 }).limit(10000).toArray(),
      database.collection('customers').find({ userId }).limit(5000).toArray(),
      database.collection('suppliers').find({ userId }).limit(5000).toArray(),
      database.collection('products').find({ userId }).limit(5000).toArray(),
    ]);

    const salesRevenue = money(transactions.filter((row) => row.type === 'sale').reduce((sum, row) => sum + Number(row.amount), 0));
    const cashExpenses = money(transactions.filter((row) => row.type === 'expense').reduce((sum, row) => sum + Number(row.amount), 0));
    const manualSales = money(transactions.filter((row) => row.type === 'sale' && row.source !== 'invoice').reduce((sum, row) => sum + Number(row.amount), 0));
    const invoiceGrossProfit = money(invoices.reduce((sum, row) => sum + Number(row.grossProfit || 0), 0));
    const grossProfit = money(invoiceGrossProfit + manualSales);
    const operatingExpenses = money(transactions
      .filter((row) => row.type === 'expense' && !['purchase', 'supplier_payment'].includes(row.source))
      .reduce((sum, row) => sum + Number(row.amount), 0));
    const netProfit = money(grossProfit - operatingExpenses);
    const purchaseCost = money(purchases.reduce((sum, row) => sum + Number(row.total), 0));
    const receivables = money(customers.reduce((sum, row) => sum + Number(row.balanceDue || 0), 0));
    const payables = money(suppliers.reduce((sum, row) => sum + Number(row.balanceDue || 0), 0));
    const inventoryCostValue = money(products.reduce((sum, row) => sum + Number(row.stockQuantity || 0) * Number(row.costPrice || 0), 0));
    const inventoryRetailValue = money(products.reduce((sum, row) => sum + Number(row.stockQuantity || 0) * Number(row.sellingPrice || 0), 0));
    const lowStock = products
      .filter((row) => Number(row.stockQuantity || 0) <= Number(row.lowStockThreshold || 0))
      .sort((a, b) => Number(a.stockQuantity || 0) - Number(b.stockQuantity || 0))
      .slice(0, 12)
      .map((row) => ({
        id: row._id.toString(), name: row.name, sku: row.sku || '', category: row.category || 'General',
        stockQuantity: Number(row.stockQuantity) || 0, lowStockThreshold: Number(row.lowStockThreshold) || 0,
      }));

    const productMap = new Map(products.map((row) => [row._id.toString(), row]));
    const productSales = new Map();
    const customerSales = new Map();
    const categorySales = new Map();
    for (const invoice of invoices) {
      const customerKey = invoice.customerId?.toString() || `walkin:${invoice.customerName || 'Walk-in customer'}`;
      const customer = customerSales.get(customerKey) || { name: invoice.customerName || 'Walk-in customer', invoices: 0, revenue: 0 };
      customer.invoices += 1;
      customer.revenue += Number(invoice.total || 0);
      customerSales.set(customerKey, customer);
      for (const item of invoice.items || []) {
        const key = item.productId.toString();
        const current = productSales.get(key) || { name: item.name, sku: item.sku || '', quantity: 0, revenue: 0 };
        current.quantity += Number(item.quantity || 0);
        current.revenue += Number(item.lineTotal || 0);
        productSales.set(key, current);
        const category = productMap.get(key)?.category || 'General';
        categorySales.set(category, (categorySales.get(category) || 0) + Number(item.lineTotal || 0));
      }
    }

    const bestProducts = [...productSales.values()]
      .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
      .slice(0, 10)
      .map((row) => ({ ...row, revenue: money(row.revenue) }));
    const topCustomers = [...customerSales.values()]
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10)
      .map((row) => ({ ...row, revenue: money(row.revenue) }));

    const spanDays = Math.ceil((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));
    const daily = spanDays <= 62;
    const trendMap = new Map();
    for (const row of transactions) {
      const key = periodKey(row.date, daily);
      const current = trendMap.get(key) || { sales: 0, expenses: 0 };
      if (row.type === 'sale') current.sales += Number(row.amount || 0);
      else current.expenses += Number(row.amount || 0);
      trendMap.set(key, current);
    }
    const trend = sortedRows(trendMap, (period, row) => ({
      period, sales: money(row.sales), expenses: money(row.expenses), net: money(row.sales - row.expenses),
    })).sort((a, b) => a.period.localeCompare(b.period));

    const paymentMethods = new Map();
    transactions.filter((row) => row.type === 'sale').forEach((row) => {
      const key = row.method || 'Other';
      paymentMethods.set(key, (paymentMethods.get(key) || 0) + Number(row.amount || 0));
    });
    const expenseCategories = new Map();
    transactions.filter((row) => row.type === 'expense').forEach((row) => {
      const key = row.category || 'Other';
      expenseCategories.set(key, (expenseCategories.get(key) || 0) + Number(row.amount || 0));
    });

    response.json({
      range: { from: from.toISOString(), to: to.toISOString(), grouping: daily ? 'day' : 'month' },
      kpis: {
        salesRevenue, cashExpenses, grossProfit, operatingExpenses, netProfit, purchaseCost,
        receivables, payables, inventoryCostValue, inventoryRetailValue,
        invoiceCount: invoices.length, purchaseCount: purchases.length, productCount: products.length,
      },
      trend,
      bestProducts,
      topCustomers,
      lowStock,
      categorySales: sortedRows(categorySales, (name, value) => ({ name, value: money(value) })).sort((a, b) => b.value - a.value),
      paymentMethods: sortedRows(paymentMethods, (name, value) => ({ name, value: money(value) })).sort((a, b) => b.value - a.value),
      expenseCategories: sortedRows(expenseCategories, (name, value) => ({ name, value: money(value) })).sort((a, b) => b.value - a.value),
    });
  } catch (error) {
    if (error.message === 'INVALID_RANGE') return response.status(400).json({ error: 'Choose a valid date range.' });
    if (error.message === 'RANGE_TOO_LARGE') return response.status(400).json({ error: 'Choose a range of two years or less.' });
    next(error);
  }
});

export default router;
