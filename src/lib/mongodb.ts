import { Db, MongoClient } from 'mongodb';

const globalForMongo = globalThis as unknown as {
  _mongoClientPromise?: Promise<MongoClient>;
  _indexesInitialized?: Promise<void>;
};

export function isCloudflareWorkersRuntime(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    navigator.userAgent === 'Cloudflare-Workers'
  );
}

export function getDatabaseName(): string {
  const rawDbName = process.env.MONGODB_DB || 'HacksAmdavad2027';
  return rawDbName.replace(/\s+/g, '');
}

export function getMongoClient(): Promise<MongoClient> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI environment variable is not configured.');
  }

  if (!globalForMongo._mongoClientPromise) {
    const client = new MongoClient(uri);
    globalForMongo._mongoClientPromise = client.connect();
  }

  return globalForMongo._mongoClientPromise;
}

export async function ensureRegistrationIndexes(db: Db): Promise<void> {
  if (globalForMongo._indexesInitialized) {
    return globalForMongo._indexesInitialized;
  }

  const run = async () => {
    await Promise.all([
      db.collection('teams').createIndex({ teamCode: 1 }, { unique: true }),
      db.collection('teams').createIndex({ inviteToken: 1 }, { unique: true }),
      db
        .collection('teams')
        .createIndex({ teamNameNormalized: 1 }, { unique: true }),
      db.collection('teams').createIndex({ 'leader.email': 1 }),
      db
        .collection('participants')
        .createIndex({ ticketId: 1 }, { unique: true }),
      db.collection('participants').createIndex({ teamCode: 1 }),
      db.collection('participants').createIndex({ email: 1 }),
      db
        .collection('payments')
        .createIndex({ merchantOrderId: 1 }, { unique: true }),
      db.collection('payments').createIndex({ teamCode: 1 }),
      db.collection('payments').createIndex({ status: 1, createdAt: -1 }),
      db.collection('email_logs').createIndex({ createdAt: -1 }),
      db.collection('email_logs').createIndex({ ticketId: 1 }),
      db.collection('volunteers').createIndex({ code: 1 }, { unique: true }),
      db.collection('volunteers').createIndex({ email: 1 }),
      db.collection('volunteers').createIndex({ active: 1, createdAt: -1 }),
      db.collection('users').createIndex({ email: 1 }, { unique: true }),
      db.collection('users').createIndex({ createdAt: -1 }),
      db
        .collection('auth_sessions')
        .createIndex({ tokenHash: 1 }, { unique: true }),
      db
        .collection('auth_sessions')
        .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      db.collection('auth_sessions').createIndex({ email: 1 }),
      db.collection('auth_sessions').createIndex({ sessionId: 1 }),
      db
        .collection('email_otps')
        .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      db
        .collection('email_otps')
        .createIndex({ email: 1, purpose: 1, createdAt: -1 }),
      db.collection('teams').createIndex({ referralCode: 1 }),
      db.collection('participants').createIndex({ referralCode: 1 }),
      db
        .collection(process.env.MONGODB_COLLECTION || 'early_bird_interest')
        .createIndex({ createdAt: -1 }),
      db
        .collection(process.env.MONGODB_COLLECTION || 'early_bird_interest')
        .createIndex({ email: 1 }),
      db.collection('sponsor_enquiries').createIndex({ createdAt: -1 }),
      db.collection('sponsor_enquiries').createIndex({ email: 1 }),
    ]);
  };

  if (isCloudflareWorkersRuntime()) {
    await run().catch(() => {});
    return;
  }

  globalForMongo._indexesInitialized = run().catch((err) => {
    globalForMongo._indexesInitialized = undefined;
    console.warn('Mongo index initialization warning:', err);
  });
  return globalForMongo._indexesInitialized;
}

/**
 * Runs a MongoDB operation safely across both Node.js and Cloudflare Workers.
 * Workers isolates cannot share TCP sockets across requests, so each Worker
 * invocation connects with a short-lived client and closes it when finished.
 */
export async function withMongoDb<T>(
  dbName: string,
  operation: (db: Db) => Promise<T>
): Promise<T> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI environment variable is not configured.');
  }

  if (isCloudflareWorkersRuntime()) {
    const client = new MongoClient(uri, {
      maxPoolSize: 1,
      minPoolSize: 0,
      serverSelectionTimeoutMS: 5000,
      maxIdleTimeMS: 20_000,
    });
    try {
      await client.connect();
      return await operation(client.db(dbName));
    } finally {
      await client.close().catch(() => {});
    }
  }

  const client = await getMongoClient();
  return operation(client.db(dbName));
}
