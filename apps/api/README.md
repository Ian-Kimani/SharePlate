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

## Food listing endpoints

- `POST /api/v1/food-listings` — donor creates a listing.
- `GET /api/v1/food-listings/mine` — donor views owned listings and private pickup instructions.
- `GET /api/v1/food-listings/:id` — public listing details; exact pickup instructions and coordinates are omitted.
- `PATCH /api/v1/food-listings/:id` — donor edits an owned listing.
- `POST /api/v1/food-listings/:id/pause` and `/publish` — pause or republish an eligible listing.
- `DELETE /api/v1/food-listings/:id` — soft-cancel an owned listing; history is retained.

A public listing shows the approximate pickup area only. Private pickup instructions and precise
coordinates are returned only from the donor's own-listings endpoint until the confirmed-reservation
recipient workflow is implemented. Images are optional. Allergen information explicitly distinguishes
declared data from unknown/not-provided data; missing information is never a safety guarantee.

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

## Discovery

- `GET /api/v1/food-listings` lists only AVAILABLE, non-expired listings with remaining quantity.
- Supports text search, category, minimum quantity, bounded pagination, and newest/deadline sorting.
- Optional latitude/longitude enables Haversine distance ranking; an optional radius excludes listings without coordinates.
- Allergen exclusions exclude listings with a declared conflict and listings whose allergen information is unknown/not provided. This is a conservative filter, not a food-safety certification.
- Distance calculation currently runs over the eligible result set in application memory, appropriate for the small capstone dataset. A spatial index/PostGIS should replace it if the dataset grows substantially.

## Reservation endpoints

- `POST /api/v1/reservations` — recipient reserves a positive whole quantity; the API atomically decrements inventory and immediately confirms the reservation.
- `GET /api/v1/reservations/mine` — recipient views their own reservations.
- `GET /api/v1/reservations/:id` — visible only to the recipient, listing donor, or administrator.
- `PATCH /api/v1/reservations/:id/cancel` — recipient cancels a confirmed reservation; inventory is restored exactly once.
- `PATCH /api/v1/reservations/:id/collect` — listing donor/admin records collection.
- `PATCH /api/v1/reservations/:id/no-show` — listing donor/admin records a no-show after the collection deadline; inventory is not restored.

Reservation allocation uses a conditional database update inside the same transaction as the
reservation insert. This prevents two concurrent requests from reserving the same remaining units.
Exact pickup instructions are revealed to the recipient only while their reservation is confirmed,
and to the listing donor.

## Reservation endpoints

- `POST /api/v1/reservations` — recipient reserves a positive whole quantity. A conditional inventory update and reservation insert run in one transaction; successful reservations are immediately CONFIRMED.
- `GET /api/v1/reservations/mine` — recipient views their own reservation history.
- `GET /api/v1/reservations/:id` — visible only to the recipient, listing donor, or administrator.
- `PATCH /api/v1/reservations/:id/cancel` — recipient cancels a confirmed reservation; inventory is restored exactly once.
- `PATCH /api/v1/reservations/:id/collect` — listing donor/admin records collection.
- `PATCH /api/v1/reservations/:id/no-show` — listing donor/admin records a no-show after the collection deadline; inventory is not restored.

The recipient receives exact pickup instructions only while their reservation is CONFIRMED. Public
listing responses never include those instructions or precise pickup coordinates.

## Categories

- `GET /api/v1/categories` — list active food categories for donor listing forms and discovery filters.
