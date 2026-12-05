# SharePlate

SharePlate is a community food-redistribution platform that helps donors publish surplus food and
helps recipients discover, reserve, and collect it. The project supports SDG 2 (Zero Hunger),
SDG 12 (Responsible Consumption and Production), and SDG 11 (Sustainable Cities and Communities).

## Repository layout

```text
apps/
  api/       NestJS backend workspace
  web/       React frontend workspace
docs/        Architecture decisions and development guidance
spec.md      Product and technical specification
```

The project is a TypeScript monorepo managed with npm workspaces. The API and web application are
kept in separate workspaces so they can have independent dependencies and build pipelines.

## Prerequisites

- Node.js 22.14.0 (see `.nvmrc`)
- npm 10.9.2 or newer

## Getting started

```bash
nvm install
nvm use
npm install
```

See [docs/development.md](docs/development.md) for setup details and available root commands.

## Project documentation

- [Product and technical specification](spec.md)
- [Implementation roadmap](docs/implementation-roadmap.md)
- [Architecture decision: modular monolith](docs/decisions/0001-modular-monolith.md)
- [Local development guide](docs/development.md)
- [PostgreSQL and Prisma workflow](docs/database.md)

## Project status

This repository is under active capstone development. Features are added incrementally through
GitHub issues and pull requests; documentation describes intended behavior where implementation
is not yet complete.
