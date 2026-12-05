# Database development guide

SharePlate uses PostgreSQL with Prisma ORM. The schema is maintained in
`apps/api/prisma/schema.prisma`; every database change must be committed with a migration.

## Local PostgreSQL

Create a local PostgreSQL database and user, then copy the API environment template:

```bash
cp apps/api/.env.example apps/api/.env
```

Set `DATABASE_URL` in `apps/api/.env` to the connection string for your local database. The
committed example is a placeholder and is not a real credential.

## Validate and migrate

From the repository root:

```bash
npm install
npm run prisma:generate --workspace @shareplate/api
npm run prisma:validate --workspace @shareplate/api
npm run prisma:migrate:dev --workspace @shareplate/api
npm run prisma:seed --workspace @shareplate/api
```

Prisma schema validation checks the schema without connecting to a database. Migration application
requires a reachable PostgreSQL database. The initial migration is committed at
`apps/api/prisma/migrations/20261205090000_init`.

For a clean-database verification, create a disposable database, set its connection URL in
`DATABASE_URL`, and run:

```bash
npm run prisma:migrate:deploy --workspace @shareplate/api
npm run prisma:seed --workspace @shareplate/api
npm run prisma:seed --workspace @shareplate/api
```

The second seed run should make no duplicate categories because the seed uses deterministic
upserts. Do not run destructive reset commands against shared or production databases.

## Production

Use a managed PostgreSQL instance and provide `DATABASE_URL` through the hosting provider's
secret/environment settings. Apply committed migrations with
`npm run prisma:migrate:deploy --workspace @shareplate/api`. Never use
`prisma migrate dev` in production and never commit real connection strings.

## MVP data rules

- Listing and reservation quantities are positive integers; listing available quantity may reach
  zero after reservations.
- Each listing has a required unit label.
- Reservation states are CONFIRMED, COLLECTED, CANCELLED, and NO_SHOW.
- There is no timed reservation expiry or expiry worker in the MVP.
- Exact pickup instructions are private and must be filtered by server-side authorization.
- Seed data contains public category records only; it creates no fake users or personal data.
