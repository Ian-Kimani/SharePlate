# SharePlate deployment guide

This guide describes the intended capstone deployment using PostgreSQL, Render for the NestJS API,
and Vercel for the React client. Deploy only after the implementation PRs have been merged and the
CI workflow passes.

## 1. PostgreSQL database

Create a managed PostgreSQL database. Keep the connection URL private and configure it as
`DATABASE_URL` on the API service. Use the provider's internal connection URL when the API and
database are in the same hosting region/network.

Do not commit database credentials or paste production URLs into source files.

## 2. Deploy the API to Render

Create a Web Service from the SharePlate GitHub repository.

- **Root directory:** repository root
- **Runtime:** Node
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
| `FRONTEND_URL` | Exact Vercel frontend origin, e.g. `https://shareplate.example` |

If multiple frontend origins are intentionally required, provide a comma-separated list of exact
HTTP(S) origins. Do not use a wildcard in production.

After deployment, verify:

- `GET https://YOUR_API_HOST/health`
- `GET https://YOUR_API_HOST/health/ready`
- `GET https://YOUR_API_HOST/docs`

The health endpoints do not expose secrets or database details. Swagger is intended for API
inspection; do not treat it as an authorization boundary.

## 3. Deploy the frontend to Vercel

Create a Vercel project connected to the same repository.

- **Root directory:** `apps/web`
- **Framework preset:** Vite
- **Build command:** `npm run build`
- **Output directory:** `dist`

Configure:

| Variable | Value |
| --- | --- |
| `VITE_API_BASE_URL` | `https://YOUR_API_HOST/api` |

The API client appends versioned routes such as `/v1/auth/login`, so the base URL must include
`/api`. Never put `DATABASE_URL`, `JWT_SECRET`, or other server-only credentials in Vite
environment variables. Vite variables are exposed to the browser bundle.

The `apps/web/vercel.json` rewrite supports React Router deep links.

## 4. Database migrations and seed

The first deployment must apply committed migrations using:

```bash
npm run prisma:migrate:deploy --workspace @shareplate/api
```

The category seed is safe to run repeatedly:

```bash
npm run prisma:seed --workspace @shareplate/api
```

Use `prisma migrate dev` only in development when creating a new migration. Never use
`prisma migrate reset` or `prisma migrate dev` against the production database.

## 5. Local verification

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

## 6. Production acceptance checklist

- [ ] CI passes formatting, lint, type-check, unit tests, PostgreSQL e2e tests, and builds.
- [ ] A clean PostgreSQL database accepts all committed migrations.
- [ ] The category seed can run twice without duplicate rows.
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

A deployment is not complete until these flows have been tested against the public URLs.
