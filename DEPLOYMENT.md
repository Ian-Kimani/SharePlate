# SharePlate deployment guide

This guide documents the SharePlate capstone deployment: PostgreSQL for persistent data, Render for
the NestJS API, and Vercel for the React client.

## 1. Production services

- **Frontend:** https://share-plate-lg9h.vercel.app
- **Backend API:** https://shareplate-xh32.onrender.com
- **Swagger/OpenAPI:** https://shareplate-xh32.onrender.com/docs
- **Repository:** https://github.com/Ian-Kimani/SharePlate

The public URLs are deployment targets, not a substitute for the production acceptance checks at the
end of this guide. Confirm that both services are available before a presentation.

## 2. PostgreSQL database

Create a managed PostgreSQL database. Keep the connection URL private and configure it as
`DATABASE_URL` on the API service. Use the provider's internal connection URL when the API and
database are in the same hosting region/network.

Do not commit database credentials or paste production URLs into source files.

## 3. Deploy the API to Render

Create a Web Service from the SharePlate GitHub repository.

- **Root directory:** repository root
- **Runtime:** Node 22 or newer (the repository requires Node >=22.14.0)
- **Build command:**

```bash
npm install --include=dev
npm run prisma:generate --workspace @shareplate/api
npm run build --workspace @shareplate/api
```

- **Start command:**

```bash
npm run prisma:migrate:deploy --workspace @shareplate/api && npm run start:prod --workspace @shareplate/api
```

Configure these environment variables in Render:

| Variable | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `PORT` | Use the port supplied by Render |
| `DATABASE_URL` | Managed PostgreSQL connection URL |
| `JWT_SECRET` | Cryptographically random secret, at least 32 characters |
| `FRONTEND_URL` | Exact Vercel frontend origin, e.g. `https://share-plate-lg9h.vercel.app` |

If multiple frontend origins are intentionally required, provide a comma-separated list of exact
HTTP(S) origins. Do not use a wildcard in production. The value is an origin only: do not append
an API path or application route.

After deployment, verify:

- `GET https://YOUR_API_HOST/health`
- `GET https://YOUR_API_HOST/health/ready`
- `GET https://YOUR_API_HOST/docs`

The health endpoints do not expose secrets or database details. Swagger is intended for API
inspection; do not treat it as an authorization boundary.

## 4. Deploy the frontend to Vercel

Create a Vercel project connected to the same repository.

- **Root directory:** `apps/web`
- **Framework preset:** Vite
- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Install command:** `npm install --include=dev` (ensures workspace build tools are installed)

Configure:

| Variable | Value |
| --- | --- |
| `VITE_API_BASE_URL` | `https://YOUR_API_HOST/api` |

The API client appends versioned routes such as `/v1/auth/login`, so the base URL must include
`/api`. Never put `DATABASE_URL`, `JWT_SECRET`, or other server-only credentials in Vite
environment variables. Vite variables are exposed to the browser bundle.

The `apps/web/vercel.json` rewrite supports React Router deep links. After changing environment
variables, trigger a new deployment so the frontend bundle receives the updated values.

## 5. Database migrations and category initialisation

The Render Start Command applies committed Prisma migrations before starting the API:

```bash
npm run prisma:migrate:deploy --workspace @shareplate/api
```

On API startup, `PrismaService` connects to PostgreSQL and performs idempotent upserts for the six
default food categories: Bakery, Produce, Prepared meals, Pantry, Dairy, and Other. This means a
fresh production database is initialised without requiring Render Shell access or a separate manual
seed command. Repeated starts do not create duplicate category rows.

For local development, the explicit seed command is also available:

```bash
npm run prisma:seed --workspace @shareplate/api
```

Use `prisma migrate dev` only in development when creating a new migration. Never use
`prisma migrate reset` or `prisma migrate dev` against the production database.

## 6. Local verification

From the repository root:

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
npm install --include=dev
npm run prisma:generate --workspace @shareplate/api
npm run prisma:validate --workspace @shareplate/api
npm run prisma:migrate:dev --workspace @shareplate/api
npm run prisma:seed --workspace @shareplate/api
npm run start:dev --workspace @shareplate/api
```

In a second terminal:

```bash
npm run dev --workspace @shareplate/web
```

The Vite development server proxies `/api` requests to the API on `http://localhost:3000`.

## 7. Production acceptance checklist

- [ ] CI passes formatting, lint, type-check, unit tests, PostgreSQL e2e tests, and builds.
- [ ] A clean PostgreSQL database accepts all committed migrations.
- [ ] API startup initialises the six default categories.
- [ ] The categories endpoint returns the expected active categories.
- [ ] API health endpoints respond on the deployed URL.
- [ ] Swagger loads at `/docs`.
- [ ] CORS allows only the configured Vercel origin(s).
- [ ] Donor registration/login and listing creation work.
- [ ] Recipient registration/login, discovery, and reservation work.
- [ ] Concurrent reservation requests cannot oversubscribe inventory.
- [ ] Cancellation restores inventory once only.
- [ ] Exact pickup instructions are not exposed in public listing responses.
- [ ] React Router deep links refresh successfully.
- [ ] No secrets are committed or exposed in the frontend bundle.

A deployment is not complete until these flows have been tested against the public URLs. Record any
acceptance check that could not be performed and do not describe it as verified.
