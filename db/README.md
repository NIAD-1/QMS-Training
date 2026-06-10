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
