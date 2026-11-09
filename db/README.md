# Database

This directory owns the PostgreSQL schema, migrations, and seed data for NAFDAC QMS Academy.

Folders:
- `schema/`: canonical database definitions
- `migrations/`: forward-only migration history
- `seed/`: non-production seed data for local or demo environments

The source design for the data model lives in `specs/DATABASE_SCHEMA.md`.

Useful commands:
- `npm run db:generate`
- `npm run db:migrate`
- `npm run db:seed`

Prisma CLI configuration lives in `apps/web/prisma.config.ts` and explicitly points
to this directory's migration history. Do not run `migrate deploy` against a populated
production database until its existing schema has been baselined and checked against
the baseline migration. Production migrations must not be silently ignored by the
deployment build.
