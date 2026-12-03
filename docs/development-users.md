# Development users and how to reseed them

Two accounts exist so the team can log in during local development: an administrator and a common user. They are development fixtures, not production accounts.

Seed them with `pnpm seed:users`. The command is idempotent: running it again updates the same two emails instead of creating duplicates.

## Default accounts

| Role | Email | Default password |
|------|-------|------------------|
| Platform admin | `admin@lexora.com` | `LexoraDevAdmin2026!` |
| Common user | `user@lexora.com` | `LexoraDevUser2026!` |

Change these defaults for your environment through `DEV_ADMIN_PASSWORD` and `DEV_USER_PASSWORD` in the environment file. The seed reads them at run time.

## Why the old password is gone

An earlier version committed the administrator password `LexoraAdmin2026!` in `src/scripts/seed-user.ts`. That value is in git history and must be treated as compromised. The new default is different on purpose. If any database still uses the old value, rotate it; do not restore the old literal.

## Reseeding

1. Confirm `DATABASE_URL` points to the development database.
2. Run `pnpm seed:users`.
3. Log in with one of the emails above.
4. If login fails, verify the password hash was updated and that `is_active` is true.

The seed upserts `password_hash`, `full_name`, `is_platform_admin`, and `is_active`. It does not delete other users and does not change `session_version`.

The production guard runs before the script opens a database connection. If `NODE_ENV=production`, the command exits with an error. In any environment that is not `development`, both `DEV_ADMIN_PASSWORD` and `DEV_USER_PASSWORD` are mandatory; only development keeps the default passwords. Idempotency stays in development, where rerunning updates the same two rows.

## Production warning

Never run `pnpm seed:users` against production. The command already refuses before connecting, but the rule still matters: it would otherwise create or overwrite admin accounts with known development passwords. Production users must be created through the admin user-management endpoints with a strong password, and the development credentials must never be reused.

## Checklist

- [ ] `pnpm seed:users` completed without errors.
- [ ] Both accounts can log in.
- [ ] The passwords are hashes in the database, never plain text.
- [ ] The environment overrides are set if the defaults are not acceptable.
- [ ] The old `LexoraAdmin2026!` password is not present in any environment.
