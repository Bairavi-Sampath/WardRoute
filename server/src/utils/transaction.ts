import mongoose, { type ClientSession } from 'mongoose';

/**
 * Runs an operation inside a MongoDB ACID transaction when connected to a replica set,
 * and falls back gracefully on standalone MongoDB instances (e.g., local single-node dev or MongoMemoryServer).
 */
export async function runInOptionalTransaction<T>(
  work: (session: ClientSession | undefined) => Promise<T>,
): Promise<T> {
  const session = await mongoose.startSession();
  try {
    let result!: T;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (
      msg.includes('Transaction numbers are only allowed on a replica set') ||
      msg.includes('replica set')
    ) {
      return work(undefined);
    }
    throw err;
  } finally {
    await session.endSession();
  }
}
