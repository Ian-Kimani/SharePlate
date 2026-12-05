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
`GET /health/ready` is the readiness endpoint.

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
