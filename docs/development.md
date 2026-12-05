# Local development

## Prerequisites

- Node.js 22.14.0 (use a version manager such as nvm).
- npm 10.9.2.
- Git.

The repository uses npm workspaces. The API lives in `apps/api` and the web client lives in
`apps/web`. Each application owns its runtime dependencies and application-specific scripts;
the root package coordinates shared checks.

## Setup

```bash
nvm install
nvm use
npm install
```

## Root commands

| Command | Purpose |
| --- | --- |
| `npm run lint` | Lint repository JavaScript and TypeScript files. |
| `npm run format` | Format supported files with Prettier. |
| `npm run format:check` | Check formatting without modifying files. |
| `npm run typecheck` | Run type-check scripts defined by workspaces. |
| `npm test` | Run test scripts defined by workspaces. |
| `npm run build` | Run build scripts defined by workspaces. |

Workspace commands are delegated with npm's `--workspaces --if-present` behavior, so a workspace
can add its checks as its application is introduced. Application setup issues will add the
NestJS and React-specific scripts.

## Environment variables

Never commit real credentials. Each application must document required variables and provide a
safe `.env.example` when its configuration is introduced. Local `.env` files are ignored.
