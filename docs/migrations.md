# Run and revert database migrations safely

The database schema is now owned by TypeORM migrations in `src/migrations`. A migration is a versioned recipe that moves the database from one known state to the next. This replaces the historical Supabase SQL files for future changes; those files stay untouched as history.

The goal: any teammate can create, apply, or revert a schema change without guessing which SQL file is current.

## Quick path

1. Copy `.env.example` to `.env.<environment>` and fill in `DATABASE_URL` and `JWT_SECRET`.
2. Apply pending migrations: `pnpm migration:run`.
3. Confirm the `migrations` table lists the applied entries.
4. To undo the last one: `pnpm migration:revert`.

## Commands

| Goal | Command | What it does |
|------|---------|--------------|
| Create a migration skeleton | `pnpm migration:create add-example-column` | Writes `src/migrations/<timestamp>-add-example-column.ts` without touching the database. |
| Apply pending migrations | `pnpm migration:run` | Runs every migration not yet recorded in the `migrations` table. |
| Revert the last migration | `pnpm migration:revert -- --confirm` | Runs `down()` on the most recent applied migration. Refused in production and without confirmation. |
| Seed development users | `pnpm seed:users` | Creates or updates the two development accounts. |

Always review the generated file before writing SQL. The generator only creates a skeleton.

## New migrations are discovered automatically

`AppDataSource` registers every file in `src/migrations` that matches the migration glob, so `migration:create` and `migration:run` no longer drift apart. A generated file is visible to `migration:run` in the same working directory, with no manual import.

The flow is: create the skeleton, write `up()` and `down()`, run it on a development database, then revert it once to prove `down()` works. The offline test suite asserts that a newly generated file appears in the discovery list; it cannot assert the database result without a live connection.

`00000000000003_model_search_vector.ts` adds the stored Spanish `search_vector` column to models and replaces the expression index with a GIN index on that column. PostgreSQL keeps the vector current when searchable model fields change.

`00000000000004_search_log_filters.ts` adds a JSONB `filters` column to no-results search logs. Its `down()` removes the column and its recorded filter data.

Reverting is destructive by design. `migrate.ts` refuses `undo` in production and refuses it without `--confirm` (or `MIGRATION_UNDO_CONFIRM=true`), because the baseline `down()` drops every application table.

## Pooler and direct connections

Supabase offers two doors to the same database. The direct connection is like walking into the kitchen; the pooler (Supabase's connection multiplexer) is like ordering at the front desk. The front desk keeps a small number of kitchen slots and shares them between many customers, which is what a serverless or short-lived backend needs.

Use the Session Pooler URL (port `5432`) in `DATABASE_URL`. Do not point migrations at a direct connection unless the pooler is down and the team explicitly agrees. Migrations hold a transaction and a lock, so running them through an unstable connection is the most common way to leave a half-applied schema.

`DATABASE_SSL=true` is the default, and the server certificate is verified (`rejectUnauthorized: true`). If a development machine cannot trust the Supabase chain, set `DATABASE_SSL_REJECT_UNAUTHORIZED=false`; that opt-out is forced back to `true` in production. Set `DATABASE_SSL=false` only for a local PostgreSQL instance that does not use TLS at all; it does not mean "encrypt without verifying".

## Before touching production

- Take a backup or confirm the provider's point-in-time recovery window covers the change.
- Run the migration on a staging copy first.
- Read the migration `down()` and know whether it loses data. Dropping a column or a table is destructive; a backup is the only recovery.
- Avoid running two migrations at the same time from two machines.

`00000000000002_baseline_schema.ts` drops every application table in `down()`. That is intentional for a clean local reset, and dangerous in production. Read the filename and the `down()` body before reverting.

## What about the old Supabase SQL files

Files under `supabase/migrations/*.sql` are historical. They are not TypeORM migrations and must not be edited. The TypeORM baseline uses `CREATE TABLE IF NOT EXISTS` and `ADD COLUMN IF NOT EXISTS`, so running it against a database that already has the legacy tables converges instead of failing.

If a legacy database is already on the expected shape, run `pnpm migration:run` once. The baseline will record itself as applied and make no destructive change. Do not hand-insert rows into the `migrations` table unless the team agrees; a wrong timestamp hides a real pending change.

## Checklist

- [ ] `.env.<environment>` has `DATABASE_URL`, `JWT_SECRET`, `DATABASE_SSL`, `DB_POOL_MAX`.
- [ ] `pnpm migration:run` finished without errors.
- [ ] The `migrations` table shows the expected entries.
- [ ] The Corrientes jurisdiction exists exactly once.
- [ ] A backup exists before any production change.
- [ ] Any revert was run with `--confirm`, never in production, and only after reading `down()`.

## Next step

Read `docs/authorization.md` before adding endpoints that read private data.
