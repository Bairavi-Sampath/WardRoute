import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { env } from '../config/env.js';
import { migrateMaintenanceTaskIssueIdIndex } from './migrations/maintenanceTaskIssueIdIndex.js';

function optionValue(name: string): string | undefined {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const apply = args.includes('--apply');
  const expectedHost = optionValue('--expected-host');
  const expectedDatabase = optionValue('--expected-database');

  if (dryRun === apply) {
    throw new Error('Specify exactly one of --dry-run or --apply.');
  }
  if (!args.includes('--confirm-staging')) {
    throw new Error('Refusing to connect without --confirm-staging.');
  }
  if (!expectedHost || !expectedDatabase) {
    throw new Error(
      'Specify --expected-host and --expected-database to confirm the target.',
    );
  }

  const uri = new URL(env.MONGODB_URI);
  const actualHost = uri.hostname;
  const actualDatabase = decodeURIComponent(uri.pathname.replace(/^\/+/, ''));
  if (
    actualHost.toLowerCase() !== expectedHost.toLowerCase() ||
    actualDatabase !== expectedDatabase
  ) {
    throw new Error(
      'Configured database does not match the explicitly confirmed staging host and database.',
    );
  }

  try {
    const connection = await connectDatabase(env.MONGODB_URI);
    const database = connection.db;
    if (!database) throw new Error('Configured database connection is unavailable.');
    const report = await migrateMaintenanceTaskIssueIdIndex(
      database.collection('maintenancetasks'),
      apply,
    );
    console.log(JSON.stringify({ database: actualDatabase, report }, null, 2));
    if (report.status === 'blocked') process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
}

main().catch((error: unknown) => {
  const name = error instanceof Error ? error.name : 'Error';
  const message =
    error instanceof Error
      ? error.message
          .replace(env.MONGODB_URI, '[REDACTED_MONGODB_URI]')
          .replace(/mongodb(?:\+srv)?:\/\/[^\s"'`]+/gi, '[REDACTED_MONGODB_URI]')
      : 'Migration failed.';
  console.error(`${name}: ${message}`);
  process.exitCode = 1;
});
