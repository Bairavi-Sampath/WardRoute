import mongoose from 'mongoose';

export const MAINTENANCE_TASK_ISSUE_ID_INDEX_NAME =
  'issueId_unique_objectId';

const TARGET_INDEX_FILTER = { issueId: { $type: 'objectId' } };

type MongoCollection = mongoose.mongo.Collection;
type MongoIndex = mongoose.mongo.IndexDescription;

export interface MaintenanceTaskIssueIdIndexMigrationReport {
  status: 'ready' | 'already-current' | 'blocked' | 'applied';
  issueIdCounts: {
    missing: number;
    null: number;
    objectId: number;
    otherTypes: Array<{ type: string; count: number }>;
  };
  duplicateIssueIds: Array<{ issueId: string; count: number }>;
  issueIdIndexes: string[];
  blockers: string[];
  droppedIndexes: string[];
}

interface IssueIdTypeCount {
  _id: string;
  count: number;
}

interface DuplicateIssueIdGroup {
  _id: mongoose.mongo.ObjectId;
  count: number;
}

function isSingleFieldIssueIdIndex(index: MongoIndex): boolean {
  const keys = Object.entries(index.key);
  return keys.length === 1 && keys[0]?.[0] === 'issueId' && keys[0][1] === 1;
}

function isTargetIndex(index: MongoIndex): boolean {
  const filter = index.partialFilterExpression;
  const issueIdFilter = filter?.issueId;
  return (
    index.name === MAINTENANCE_TASK_ISSUE_ID_INDEX_NAME &&
    isSingleFieldIssueIdIndex(index) &&
    index.unique === true &&
    index.sparse !== true &&
    Boolean(filter) &&
    Object.keys(filter ?? {}).length === 1 &&
    Boolean(issueIdFilter) &&
    Object.keys(issueIdFilter ?? {}).length === 1 &&
    issueIdFilter?.$type === 'objectId'
  );
}

export async function migrateMaintenanceTaskIssueIdIndex(
  collection: MongoCollection,
  apply: boolean,
): Promise<MaintenanceTaskIssueIdIndexMigrationReport> {
  const [typeCounts, duplicateGroups, indexes] = await Promise.all([
    collection
      .aggregate<IssueIdTypeCount>([
        { $project: { issueIdType: { $type: '$issueId' } } },
        { $group: { _id: '$issueIdType', count: { $sum: 1 } } },
      ])
      .toArray(),
    collection
      .aggregate<DuplicateIssueIdGroup>([
        {
          $match: {
            $expr: { $eq: [{ $type: '$issueId' }, 'objectId'] },
          },
        },
        { $group: { _id: '$issueId', count: { $sum: 1 } } },
        { $match: { count: { $gt: 1 } } },
        { $sort: { count: -1, _id: 1 } },
      ])
      .toArray(),
    collection.listIndexes().toArray(),
  ]);

  const countForType = (type: string) =>
    typeCounts.find((entry) => entry._id === type)?.count ?? 0;
  const otherTypes = typeCounts
    .filter(
      ({ _id }) =>
        _id !== 'missing' && _id !== 'null' && _id !== 'objectId',
    )
    .map(({ _id, count }) => ({ type: _id, count }));
  const duplicateIssueIds = duplicateGroups.map(({ _id, count }) => ({
    issueId: String(_id),
    count,
  }));
  const issueIdIndexes = indexes.filter(isSingleFieldIssueIdIndex);
  const targetExists = issueIdIndexes.some(isTargetIndex);
  const indexesToReplace = issueIdIndexes.filter((index) => !isTargetIndex(index));
  const unsupportedIndexes = indexesToReplace.filter(
    ({ name }) =>
      name !== 'issueId_1' &&
      name !== MAINTENANCE_TASK_ISSUE_ID_INDEX_NAME,
  );
  const blockers: string[] = [];

  if (otherTypes.length > 0) {
    blockers.push(
      `Unsupported issueId BSON types: ${otherTypes
        .map(({ type, count }) => `${type} (${count})`)
        .join(', ')}. Expected only missing, null, or ObjectId values.`,
    );
  }
  if (duplicateIssueIds.length > 0) {
    blockers.push(
      `Duplicate ObjectId issue references: ${duplicateIssueIds
        .map(({ issueId, count }) => `${issueId} (${count} tasks)`)
        .join(', ')}.`,
    );
  }
  if (unsupportedIndexes.length > 0) {
    blockers.push(
      `Unexpected issueId index names require manual review: ${unsupportedIndexes
        .map(({ name }) => name)
        .join(', ')}.`,
    );
  }

  const report: MaintenanceTaskIssueIdIndexMigrationReport = {
    status: blockers.length > 0 ? 'blocked' : targetExists && indexesToReplace.length === 0 ? 'already-current' : 'ready',
    issueIdCounts: {
      missing: countForType('missing'),
      null: countForType('null'),
      objectId: countForType('objectId'),
      otherTypes,
    },
    duplicateIssueIds,
    issueIdIndexes: issueIdIndexes.map(({ name }) => name),
    blockers,
    droppedIndexes: [],
  };

  if (blockers.length > 0 || !apply || report.status === 'already-current') {
    return report;
  }

  for (const index of indexesToReplace) {
    if (index.name) {
      await collection.dropIndex(index.name);
      report.droppedIndexes.push(index.name);
    }
  }

  if (!targetExists) {
    await collection.createIndex(
      { issueId: 1 },
      {
        name: MAINTENANCE_TASK_ISSUE_ID_INDEX_NAME,
        unique: true,
        partialFilterExpression: TARGET_INDEX_FILTER,
      },
    );
  }

  const verifiedIndexes = await collection.listIndexes().toArray();
  if (!verifiedIndexes.some(isTargetIndex)) {
    throw new Error(
      'Maintenance task issueId index migration did not produce the expected unique partial index.',
    );
  }

  report.issueIdIndexes = verifiedIndexes
    .filter(isSingleFieldIssueIdIndex)
    .map(({ name }) => name);
  report.status = 'applied';
  return report;
}
