# Database migrations

## Maintenance task issue index

The migration replaces the legacy non-sparse unique `issueId` index with a
unique partial index that applies only to BSON ObjectId references. It does not
modify task documents and refuses to proceed when duplicate links, unexpected
`issueId` types, or unfamiliar `issueId` indexes are found.

Run this only after confirming that `server/.env` points to the approved staging
Atlas database. The command also requires the expected hostname and database
name to match the configured URI; do not use production values.

From PowerShell:

```powershell
Set-Location F:\WardRoute\server
$env:WARDROUTE_STAGING_HOST = Read-Host "Previously confirmed staging Atlas hostname"

npm run migrate:maintenance-task-issue-index -- --dry-run --confirm-staging --expected-host $env:WARDROUTE_STAGING_HOST --expected-database wardroute
```

Review the report and confirm `duplicateIssueIds` and `issueIdCounts.otherTypes`
are empty before applying. After staging approval, run:

```powershell
npm run migrate:maintenance-task-issue-index -- --apply --confirm-staging --expected-host $env:WARDROUTE_STAGING_HOST --expected-database wardroute
```

The apply command repeats all preflight checks, replaces only the single-field
`issueId` index, and verifies the resulting index. It is safe to rerun after a
successful migration.
