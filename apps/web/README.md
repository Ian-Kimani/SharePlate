# SharePlate web

React + TypeScript client built with Vite.

## Run locally

Start the NestJS API on port 3000, then from the repository root:

```bash
cp apps/web/.env.example apps/web/.env
npm install
npm run dev --workspace @shareplate/web
```

The web app runs on port 5173. Vite proxies `/api` requests to `http://localhost:3000`, so the
default `VITE_API_BASE_URL=/api` works locally. The API uses the `/api/v1` route prefix.

## Core screens

- `/register` and `/login`: donor/recipient account creation and sign-in.
- `/browse`: public available-food discovery with text/category filters and reservation actions.
- `/donor`: donor listing creation and pause/publish/cancel management.
- `/recipient`: reservation history, confirmed pickup instructions, and cancellation.
- `/about`: product purpose and SDG alignment.

Authentication tokens are held in browser session storage and sent as bearer tokens. This is a
capstone MVP session approach; production hardening should consider secure, HttpOnly cookie-based
sessions and CSRF protections.

## Deployment

Deploy this workspace to Vercel with the project root set to `apps/web` and build command
`npm run build`. Set `VITE_API_BASE_URL` to the deployed API origin plus `/api`, for example
`https://your-api-host.example/api`. On the API host, set `FRONTEND_URL` to the exact deployed
frontend origin so NestJS CORS permits the browser requests.

Never put database credentials or JWT signing secrets in `VITE_*` variables.

## Checks

```bash
npm run lint --workspace @shareplate/web
npm run typecheck --workspace @shareplate/web
npm test --workspace @shareplate/web
npm run build --workspace @shareplate/web
```

The browser client owns its API boundary in `src/lib/api.ts`; it must not import NestJS or Prisma
server modules.
