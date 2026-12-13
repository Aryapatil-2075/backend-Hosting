import mongoose from 'mongoose';
import { connectDatabase, disconnectDatabase } from '../../src/config/database';
import { env } from '../../src/config/env';

export async function connectTestDb(): Promise<void> {
  if (!env.testMongoUri.includes('test')) {
    throw new Error('MONGODB_TEST_URI must point to a test database');
  }
  await connectDatabase(env.testMongoUri);
}

export async function clearDatabase(): Promise<void> {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
}

export async function closeTestDb(): Promise<void> {
  await disconnectDatabase();
}
