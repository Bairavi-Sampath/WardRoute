import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { migrateMaintenanceTaskIssueIdIndex } from '../scripts/migrations/maintenanceTaskIssueIdIndex.js';
import { MAINTENANCE_TASK_ISSUE_ID_INDEX_NAME } from '../scripts/migrations/maintenanceTaskIssueIdIndex.js';

let mongod: MongoMemoryServer;

describe('Maintenance task issueId index migration', () => {
  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('replaces the legacy index, preserves unrelated indexes, and is repeatable', async () => {
    const collection = mongoose.connection.db!.collection(
      'maintenance_task_index_migration',
    );
    const issueId = new mongoose.Types.ObjectId();
    await collection.insertMany([
      { title: 'Legacy standalone task' },
      { title: 'Linked task', issueId },
    ]);
    await collection.createIndex(
      { issueId: 1 },
      { name: 'issueId_1', unique: true },
    );
    await collection.createIndex({ status: 1 }, { name: 'status_1' });

    const dryRun = await migrateMaintenanceTaskIssueIdIndex(
      collection,
      false,
    );
    expect(dryRun.status).toBe('ready');
    expect(dryRun.issueIdCounts).toMatchObject({
      missing: 1,
      null: 0,
      objectId: 1,
    });
    expect(
      (await collection.listIndexes().toArray()).some(
        ({ name }) => name === 'issueId_1',
      ),
    ).toBe(true);

    const applied = await migrateMaintenanceTaskIssueIdIndex(collection, true);
    expect(applied.status).toBe('applied');
    expect(applied.droppedIndexes).toEqual(['issueId_1']);

    const migratedIndexes = await collection.listIndexes().toArray();
    const issueIndex = migratedIndexes.find(
      ({ name }) => name === MAINTENANCE_TASK_ISSUE_ID_INDEX_NAME,
    );
    expect(issueIndex?.unique).toBe(true);
    expect(issueIndex?.partialFilterExpression).toEqual({
      issueId: { $type: 'objectId' },
    });
    expect(migratedIndexes.some(({ name }) => name === 'status_1')).toBe(true);

    await collection.insertMany([
      { title: 'Second standalone task' },
      { title: 'Third standalone task' },
      { title: 'First null issue link', issueId: null },
      { title: 'Second null issue link', issueId: null },
    ]);
    const secondIssueId = new mongoose.Types.ObjectId();
    await collection.insertOne({
      title: 'Second linked task',
      issueId: secondIssueId,
    });
    await expect(
      collection.insertOne({
        title: 'Duplicate issue link',
        issueId: secondIssueId,
      }),
    ).rejects.toMatchObject({ code: 11000 });

    const repeated = await migrateMaintenanceTaskIssueIdIndex(
      collection,
      true,
    );
    expect(repeated.status).toBe('already-current');
    expect(await collection.countDocuments({})).toBe(7);
  });

  it('blocks duplicate valid references and unexpected BSON types without changing indexes or records', async () => {
    const collection = mongoose.connection.db!.collection(
      'maintenance_task_index_conflicts',
    );
    const duplicateIssueId = new mongoose.Types.ObjectId();
    await collection.insertMany([
      { title: 'Duplicate link one', issueId: duplicateIssueId },
      { title: 'Duplicate link two', issueId: duplicateIssueId },
      { title: 'Unexpected string link', issueId: 'not-an-object-id' },
    ]);

    const result = await migrateMaintenanceTaskIssueIdIndex(collection, true);
    expect(result.status).toBe('blocked');
    expect(result.duplicateIssueIds).toEqual([
      { issueId: String(duplicateIssueId), count: 2 },
    ]);
    expect(result.issueIdCounts.otherTypes).toEqual([
      { type: 'string', count: 1 },
    ]);
    expect(result.blockers).toHaveLength(2);
    expect(
      (await collection.listIndexes().toArray()).some(
        ({ name }) => name === MAINTENANCE_TASK_ISSUE_ID_INDEX_NAME,
      ),
    ).toBe(false);
    expect(await collection.countDocuments({})).toBe(3);
  });
});
