# SharePlate web

React + TypeScript client built with Vite.

## Run locally

```bash
cp apps/web/.env.example apps/web/.env
npm install
npm run dev --workspace @shareplate/web
```

The development server runs on port 5173. Set `VITE_API_BASE_URL` to the API origin when the
frontend should call the backend directly. The default `/api` value is intended for a same-origin
proxy in development/production.

## Checks

```bash
npm run lint --workspace @shareplate/web
npm run typecheck --workspace @shareplate/web
npm test --workspace @shareplate/web
npm run build --workspace @shareplate/web
```

The browser client owns its API boundary in `src/lib/api.ts`; it must not import NestJS or Prisma
server modules.
