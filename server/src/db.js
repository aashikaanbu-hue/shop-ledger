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
    database.collection('users').createIndex(
      { resetTokenExpiresAt: 1 },
      { expireAfterSeconds: 0, partialFilterExpression: { resetTokenExpiresAt: { $type: 'date' } } },
    ),
  ]);

  return database;
}

export function getDatabase() {
  if (!database) throw new Error('Database is not connected.');
  return database;
}

export async function closeDatabase() {
  if (client) await client.close();
}
