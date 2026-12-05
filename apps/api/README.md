# SharePlate API

NestJS modular-monolith API workspace.

## Run locally

From the repository root:

```bash
cp apps/api/.env.example apps/api/.env
npm install
npm run start:dev --workspace @shareplate/api
```

The API listens on port 3000 by default. `GET /health` is the liveness endpoint and
`GET /health/ready` is the readiness endpoint.

## Checks

```bash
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
- `test`: HTTP-level end-to-end tests.

Feature areas should be added as bounded-context modules; controllers handle transport concerns,
services hold application behavior, and persistence is introduced through the Prisma layer in #4.
