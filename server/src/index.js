import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config.js';
import { closeDatabase, connectDatabase } from './db.js';
import analyticsRoutes from './routes/analytics.js';
import authRoutes from './routes/auth.js';
import customerRoutes from './routes/customers.js';
import invoiceRoutes from './routes/invoices.js';
import productRoutes from './routes/products.js';
import profileRoutes from './routes/profile.js';
import purchaseRoutes from './routes/purchases.js';
import supplierRoutes from './routes/suppliers.js';
import transactionRoutes from './routes/transactions.js';

const app = express();
app.disable('x-powered-by');
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || config.clientUrls.includes(origin)) return callback(null, true);
    return callback(new Error('Origin is not allowed.'));
  },
}));
app.use(express.json({ limit: '384kb' }));

app.get('/api/health', (_request, response) => response.json({ status: 'ok' }));
app.use('/api/analytics', analyticsRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/products', productRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/purchases', purchaseRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/transactions', transactionRoutes);

app.use((_request, response) => response.status(404).json({ error: 'Route not found.' }));
app.use((error, _request, response, _next) => {
  console.error(error);
  response.status(500).json({ error: 'Server error. Please try again.' });
});

await connectDatabase();
const server = app.listen(config.port, () => {
  console.log(`Shop Ledger API running on port ${config.port}`);
});

async function shutdown() {
  server.close(async () => {
    await closeDatabase();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
