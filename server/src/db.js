import { MongoClient } from 'mongodb';
import { config } from './config.js';

let client;
let database;

export async function connectDatabase() {
  if (database) return database;

  client = new MongoClient(config.mongoUri, {
    maxPoolSize: 10,
    minPoolSize: 0,
    serverSelectionTimeoutMS: 15000,
  });
  await client.connect();
  database = client.db(config.mongoDb);

  await Promise.all([
    database.collection('users').createIndex({ email: 1 }, { unique: true }),
    database.collection('transactions').createIndex({ userId: 1, date: -1 }),
    database.collection('products').createIndex({ userId: 1, name: 1 }),
    database.collection('products').createIndex(
      { userId: 1, skuNormalized: 1 },
      { unique: true, partialFilterExpression: { skuNormalized: { $type: 'string' } } },
    ),
    database.collection('invoices').createIndex({ userId: 1, date: -1 }),
    database.collection('invoices').createIndex({ userId: 1, invoiceNumber: 1 }, { unique: true }),
  ]);

  return database;
}

export function getDatabase() {
  if (!database) throw new Error('Database is not connected.');
  return database;
}

export function getClient() {
  if (!client) throw new Error('Database is not connected.');
  return client;
}

export async function closeDatabase() {
  if (client) await client.close();
}
