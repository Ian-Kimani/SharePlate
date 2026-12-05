# SharePlate API

NestJS modular-monolith API workspace with PostgreSQL persistence through Prisma.

## Run locally

From the repository root:

```bash
cp apps/api/.env.example apps/api/.env
npm install
npm run prisma:generate --workspace @shareplate/api
npm run prisma:migrate:dev --workspace @shareplate/api
npm run prisma:seed --workspace @shareplate/api
npm run start:dev --workspace @shareplate/api
```

The API listens on port 3000 by default. `GET /health` is the liveness endpoint and
`GET /health/ready` is the readiness endpoint. Versioned routes use `/api/v1`; Swagger UI is at
`/docs`.

## Authentication and profiles

- `POST /api/v1/auth/register` creates a DONOR or RECIPIENT account and returns a bearer token.
- `POST /api/v1/auth/login` authenticates an account.
- `GET /api/v1/auth/me` returns the authenticated account.
- `GET /api/v1/users/me` and `PATCH /api/v1/users/me` manage the current user's safe profile fields.
- `POST /api/v1/organizations`, `GET /api/v1/organizations/me`, and
  `PATCH /api/v1/organizations/me` manage the donor's single owned organization.

Public registration cannot create an ADMIN. Admin accounts must be provisioned through a trusted
operator/database process, never by accepting a client-supplied ADMIN role. Passwords are hashed;
password hashes are never returned. Protected routes verify the JWT and re-check that the account
is active.

Set a strong, random `JWT_SECRET` of at least 32 characters in `apps/api/.env`. Do not use the
committed example value in production.

## Database workflow

- Edit `prisma/schema.prisma` for model changes.
- Create migrations locally with `npm run prisma:migrate:dev --workspace @shareplate/api`.
- Commit both the schema and generated migration directory.
- Use `npm run prisma:migrate:deploy --workspace @shareplate/api` in deployment.
- Seed development/test categories with `npm run prisma:seed --workspace @shareplate/api`. The seed uses deterministic upserts and is safe to run repeatedly.

Never use `prisma migrate dev` against production. Never commit a real database URL.

## Checks

```bash
npm run prisma:validate --workspace @shareplate/api
npm run lint --workspace @shareplate/api
npm run typecheck --workspace @shareplate/api
npm test --workspace @shareplate/api
npm run test:e2e --workspace @shareplate/api
npm run build --workspace @shareplate/api
```

## Structure

- `src/config`: validated runtime configuration.
- `src/common`: cross-cutting HTTP middleware and exception handling.
- `src/health`: health and readiness endpoints.
- `src/prisma`: Prisma client lifecycle and Nest module.
- `prisma`: schema, migrations, and deterministic seed.
- `test`: HTTP-level end-to-end tests.

Feature areas should be added as bounded-context modules; controllers handle transport concerns,
services hold application behavior, and persistence is injected through PrismaService.
