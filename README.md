# SharePlate
### Share surplus. Reduce waste. Feed communities.

SharePlate is a community food-redistribution platform that helps food donors make surplus food discoverable and helps recipients reserve it for collection. It provides a shared digital workflow for food listings, discovery, inventory-aware reservations, and collection tracking.

**Live application:** https://share-plate-lg9h.vercel.app  
**Backend API:** https://shareplate-xh32.onrender.com  
**API documentation:** https://shareplate-xh32.onrender.com/docs  
**Repository:** https://github.com/Ian-Kimani/SharePlate

> SharePlate coordinates discovery and collection. It does not certify food as safe, guarantee donor claims, provide delivery, or replace local food-safety requirements. Users should review food descriptions, allergen declarations, storage guidance, and collection details before making arrangements.

---

## Table of contents

- [The problem](#the-problem)
- [Our solution](#our-solution)
- [Sustainable Development Goals](#sustainable-development-goals)
- [How SharePlate works](#how-shareplate-works)
- [Implemented functionality](#implemented-functionality)
- [Technology and architecture](#technology-and-architecture)
- [Data model](#data-model)
- [Reservation integrity and privacy](#reservation-integrity-and-privacy)
- [API overview](#api-overview)
- [Run locally](#run-locally)
- [Environment configuration](#environment-configuration)
- [Testing and quality checks](#testing-and-quality-checks)
- [Deployment](#deployment)
- [Repository structure](#repository-structure)
- [Known limitations and future work](#known-limitations-and-future-work)
- [Project documentation](#project-documentation)
- [Contributing](#contributing)
- [Project context](#project-context)

## The problem

Food businesses, institutions, households, and community organisations can have usable surplus food that is difficult to redistribute in time. At the same time, individuals and community groups may not know what food is available nearby, how much is available, or how to coordinate collection.

This creates a coordination gap: potential donors and recipients may exist in the same community without a simple, shared way to find one another.

SharePlate addresses this specific gap with a digital platform for publishing surplus food, discovering available listings, reserving quantities, and coordinating collection.

## Our solution

SharePlate brings two primary user journeys into one application:

- **Donors** can create and manage food listings, specify quantities and collection deadlines, provide allergen and storage information, and manage reservations.
- **Recipients** can browse and search available food, inspect listing details, reserve quantities, and access collection instructions for their confirmed reservations.

The platform is designed around practical community redistribution rather than payments or delivery logistics. A listing communicates what is available and when it can be collected; a reservation records the quantity allocated to a recipient.

## Sustainable Development Goals

SharePlate contributes to the following United Nations Sustainable Development Goals:

| Goal | Connection to SharePlate |
| --- | --- |
| **SDG 2 — Zero Hunger** | Makes available surplus food easier for people and community organisations to discover and request. |
| **SDG 12 — Responsible Consumption and Production** | Supports the redistribution of usable surplus food instead of allowing it to go undiscovered and potentially become waste. |
| **SDG 11 — Sustainable Cities and Communities** | Gives local donors and recipients a shared way to coordinate community-level food collection. |

These are intended contributions, not claims of measured impact. The application does not currently calculate verified meals provided, people fed, food waste avoided, or emissions saved. Any future impact reporting should use clearly defined quantities and recorded collection events.

## How SharePlate works

### 1. A donor publishes surplus food

1. The donor creates an account and signs in.
2. The donor opens the donor dashboard and creates a listing.
3. The listing includes a title, description, category, whole-number quantity, unit, collection deadline, approximate pickup area, and allergen information.
4. The donor provides private pickup instructions for confirmed collection arrangements.
5. The listing becomes discoverable when it is eligible and available.

Donors can review their own listings and manage their availability by pausing, republishing, editing, or cancelling eligible listings.

### 2. A recipient discovers food

1. The recipient creates an account and signs in.
2. The recipient browses available listings.
3. The recipient can search and use the available listing filters.
4. The recipient opens a listing to review its description, quantity, deadline, allergen information, and approximate pickup area.
5. The recipient chooses a quantity and submits a reservation.

### 3. SharePlate records the reservation

A successful reservation is immediately marked **CONFIRMED**. The backend checks available inventory and creates the reservation as one database transaction. A recipient can view their reservation and, when eligible, access the exact pickup instructions.

### 4. Collection or cancellation is recorded

The reservation lifecycle supports:

- **CONFIRMED:** quantity has been reserved and awaits collection.
- **COLLECTED:** the donor or an authorised administrator records the handover.
- **CANCELLED:** the reservation is cancelled and the reserved quantity is released once.
- **NO_SHOW:** an authorised donor or administrator records a missed collection after the collection deadline. This does not restore inventory.

## Implemented functionality

The following describes the current MVP implementation. It intentionally distinguishes shipped functionality from ideas that remain future work.

### Authentication and accounts

- Donor and recipient registration.
- Login using email and password.
- Password hashing with bcrypt.
- Signed JWT bearer authentication for protected API routes.
- Authenticated profile retrieval and permitted profile updates.
- Role-aware frontend routes and server-side authorization.
- Organisation profile creation and management for an eligible donor.

### Food listing management

- Create a food listing with a category and quantity.
- Whole-number positive quantities with a human-readable unit.
- Collection deadline validation.
- Optional image URL and coordinates.
- Approximate pickup area for public discovery.
- Private pickup instructions for authorised users.
- Allergen declaration status and allergen information.
- Donor listing management, including pause, republish, update, and cancellation.
- Seeded categories: Bakery, Produce, Prepared meals, Pantry, Dairy, and Other.

### Discovery

- Public listing discovery.
- Search and listing filters supported by the API.
- Category filtering and pagination.
- Optional location-based distance filtering/sorting when coordinates are available.
- Exclusion of listings that are no longer eligible for new reservations.

### Reservations and inventory

- Recipient reservation creation.
- Recipient reservation history and details.
- Reservation cancellation.
- Donor/admin collection recording.
- Donor/admin NO_SHOW recording after the collection deadline.
- Transactional inventory allocation to prevent concurrent requests from reserving more than the available quantity.
- Inventory restoration on eligible cancellation without restoring the same reservation twice.

### API and operational support

- REST API under the `/api/v1` prefix.
- DTO-based request validation.
- Consistent API error handling.
- Request IDs for request tracing.
- CORS restricted to configured frontend origins.
- Swagger/OpenAPI documentation at `/docs`.
- Liveness and readiness endpoints.
- Prisma migrations and startup initialisation of the six default categories.

## Technology and architecture

SharePlate is a TypeScript monorepo managed with npm workspaces. It uses a modular-monolith backend: application domains are separated into NestJS modules while being deployed as one API service.

| Layer | Technology | Responsibility |
| --- | --- | --- |
| Frontend | React 19, TypeScript, Vite | User interface and donor/recipient workflows |
| Routing | React Router | Client-side navigation and protected views |
| Backend | NestJS 11, TypeScript | REST API, business rules, validation, and access control |
| Database | PostgreSQL | Persistent application data |
| ORM | Prisma 6 | Schema, migrations, queries, and transactions |
| Authentication | JWT, bcryptjs | Bearer-token authentication and password hashing |
| API documentation | Swagger / OpenAPI | API exploration and contract visibility |
| Frontend tests | Vitest, Testing Library | UI and component-level verification |
| Backend tests | Jest, Supertest | Service and HTTP/e2e verification |
| CI | GitHub Actions | Automated validation, tests, and builds |
| API hosting | Render | Deployed NestJS service |
| Frontend hosting | Vercel | Deployed React application |

### Architecture overview

```text
Recipient / Donor
       |
       v
React + TypeScript + Vite (Vercel)
       |
       | HTTPS / JSON / JWT
       v
NestJS REST API (Render)
       |
       +-- Authentication and Users
       +-- Organizations
       +-- Food Listings and Discovery
       +-- Reservations
       +-- Categories
       +-- Health and API documentation
       |
       v
Prisma ORM
       |
       v
PostgreSQL
```

The backend modules separate responsibilities for authentication, user profiles, organisations, food listings, reservations, categories, and database access. This keeps domain logic organised without introducing unnecessary microservice complexity for the capstone MVP.

## Data model

The PostgreSQL schema is managed through Prisma. Its main entities include:

| Entity | Purpose |
| --- | --- |
| `User` | Account identity, credentials hash, role, and active status |
| `Organization` | Optional organisation profile owned by a donor |
| `Category` | Food listing categories |
| `FoodListing` | Food description, quantity, deadline, pickup details, allergens, and status |
| `Reservation` | Recipient allocation, quantity, reservation code, and lifecycle state |
| `UserPreference` | Schema foundation for recipient preference data |
| `Report` | Schema foundation for reporting and moderation workflows |
| `Notification` | Schema foundation for in-app notifications |
| `AuditLog` | Schema foundation for recording important actions |

The existence of a data model does not mean every related user-facing workflow is complete. See [Known limitations and future work](#known-limitations-and-future-work).

## Reservation integrity and privacy

Food inventory must remain correct even when multiple recipients attempt to reserve the same listing at nearly the same time.

SharePlate uses a database transaction and conditional inventory update for reservation allocation. The quantity is only decremented when sufficient inventory remains, and the reservation is created within the same transaction. This avoids relying on a potentially stale quantity read in application memory.

Cancellation validates the reservation's current state before releasing inventory. A repeated or invalid state transition must not release the same quantity twice.

Pickup information is separated by sensitivity:

- Public listing responses expose an approximate pickup area.
- Exact pickup instructions are restricted to the listing donor/authorised owner and the recipient with the confirmed reservation.
- Credentials and server-only environment variables must never be committed or exposed through frontend environment variables.

Allergen information is not a food-safety certification. Missing or unknown allergen information must not be interpreted as proof that food is allergen-free.

## API overview

The API base URL is `https://shareplate-xh32.onrender.com/api/v1`.

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/auth/register` | Public | Register a donor or recipient |
| POST | `/auth/login` | Public | Sign in and receive a bearer token |
| GET | `/auth/me` | Authenticated | Get the current account |
| GET | `/users/me` | Authenticated | Get the current profile |
| PATCH | `/users/me` | Authenticated | Update permitted profile fields |
| POST | `/organizations` | Eligible donor | Create an organisation |
| GET | `/organizations/me` | Owner | Get the current user's organisation |
| PATCH | `/organizations/me` | Owner | Update the organisation |
| GET | `/categories` | Public | List active food categories |
| POST | `/food-listings` | Donor | Create a food listing |
| GET | `/food-listings` | Public | Discover listings |
| GET | `/food-listings/mine` | Donor | Get own listings |
| GET | `/food-listings/:id` | Public | Get public listing details |
| PATCH | `/food-listings/:id` | Owner | Update an owned listing |
| POST | `/food-listings/:id/pause` | Owner | Pause an available listing |
| POST | `/food-listings/:id/publish` | Owner | Republish an eligible paused listing |
| DELETE | `/food-listings/:id` | Owner | Cancel an owned listing |
| POST | `/reservations` | Recipient | Reserve available food |
| GET | `/reservations/mine` | Recipient | Get own reservations |
| GET | `/reservations/:id` | Authorised participant | Get a permitted reservation |
| PATCH | `/reservations/:id/cancel` | Authorised participant | Cancel a reservation |
| PATCH | `/reservations/:id/collect` | Donor/admin | Record collection |
| PATCH | `/reservations/:id/no-show` | Donor/admin | Record a no-show after deadline |

Health endpoints are available outside the API prefix:

- `GET /health` — liveness.
- `GET /health/ready` — readiness.

The interactive API reference is available at [Swagger documentation](https://shareplate-xh32.onrender.com/docs).

## Run locally

### Prerequisites

- Node.js 22.14.0 or newer (the repository includes `.nvmrc`).
- npm 10.9.2 or newer.
- Git.
- A PostgreSQL database for local development and integration tests.

### 1. Clone and install

```bash
git clone https://github.com/Ian-Kimani/SharePlate.git
cd SharePlate
nvm install
nvm use
npm install
```

### 2. Configure environment variables

Create local environment files from the examples:

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
```

Set the API database URL and a development-only JWT secret in `apps/api/.env`. The frontend's local API configuration should use the Vite development proxy. Never commit real credentials.

### 3. Generate Prisma Client and prepare the database

```bash
npm run prisma:generate --workspace @shareplate/api
npm run prisma:validate --workspace @shareplate/api
npm run prisma:migrate:dev --workspace @shareplate/api
npm run prisma:seed --workspace @shareplate/api
```

The API also initialises the six default categories on startup, using idempotent upserts. The explicit seed command remains useful when preparing a local database.

### 4. Start the API

```bash
npm run start:dev --workspace @shareplate/api
```

The API listens on port 3000 by default. Swagger is available at `http://localhost:3000/docs`.

### 5. Start the frontend

In a second terminal:

```bash
npm run dev --workspace @shareplate/web
```

Vite serves the frontend at `http://localhost:5173` and proxies API requests through the configured development proxy.

### Root workspace commands

| Command | Purpose |
| --- | --- |
| `npm run lint` | Run ESLint |
| `npm run format` | Format supported project files |
| `npm run format:check` | Check formatting |
| `npm run typecheck` | Run workspace type checks |
| `npm test` | Run workspace unit tests |
| `npm run build` | Build the workspaces |

Backend-specific commands are available through `--workspace @shareplate/api`, including `test:e2e`, `prisma:validate`, `prisma:migrate:deploy`, and `prisma:seed`.

## Environment configuration

### API service

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret used to sign JWTs; use a strong random value of at least 32 characters |
| `FRONTEND_URL` | Exact allowed frontend origin; multiple origins may be comma-separated |
| `NODE_ENV` | Runtime environment |
| `PORT` | Hosting platform port; Render supplies this automatically |

### Frontend

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | API base URL, including `/api` (for example, `https://shareplate-xh32.onrender.com/api`) |

Vite environment variables are included in the browser bundle. Never put `DATABASE_URL`, `JWT_SECRET`, or other private server credentials in a `VITE_*` variable.

## Testing and quality checks

The GitHub Actions workflow runs on pull requests and pushes to `main`. It provisions a disposable PostgreSQL 16 service and performs the following checks:

1. Installs npm workspace dependencies.
2. Generates the Prisma client.
3. Validates the Prisma schema.
4. Applies migrations to a clean PostgreSQL database.
5. Runs the category seed twice to verify repeatability.
6. Runs formatting, lint, and TypeScript checks.
7. Runs unit tests.
8. Runs API end-to-end tests against PostgreSQL.
9. Builds the application workspaces.

The test database is isolated from the deployed production database. A green CI run verifies the automated checks in the workflow; it does not replace manual acceptance testing of the deployed user journeys.

## Deployment

The production deployment uses:

- **Vercel** for the React frontend.
- **Render** for the NestJS API.
- **PostgreSQL** for persistent storage.

Deployment instructions, required environment variables, migration guidance, and acceptance checks are documented in [DEPLOYMENT.md](DEPLOYMENT.md).

The deployed service URLs are listed at the top of this README. Confirm both services are healthy and complete the donor-to-recipient journey on the public deployment before presenting the project.

## Repository structure

```text
SharePlate/
├── apps/
│   ├── api/
│   │   ├── prisma/             # Prisma schema, migrations, and seed
│   │   ├── src/
│   │   │   ├── auth/           # Registration, login, JWT guards
│   │   │   ├── categories/     # Food categories
│   │   │   ├── common/         # Shared filters, validation, middleware
│   │   │   ├── config/         # Environment validation
│   │   │   ├── food-listings/  # Listing management and discovery
│   │   │   ├── health/         # Liveness and readiness
│   │   │   ├── organizations/  # Donor organisation profiles
│   │   │   ├── prisma/         # Database service
│   │   │   ├── reservations/   # Reservation lifecycle and inventory
│   │   │   └── users/          # User profile operations
│   │   └── test/               # API end-to-end tests
│   └── web/
│       └── src/
│           ├── components/     # Shared UI and route protection
│           ├── context/        # Authentication context
│           ├── lib/            # API client and shared helpers
│           └── pages/          # Auth, browse, donor, recipient pages
├── docs/
│   ├── decisions/              # Architecture decision records
│   ├── database.md             # Database workflow
│   ├── demo-script.md          # 5–7 minute demo plan
│   ├── development.md          # Local development notes
│   └── implementation-roadmap.md
├── .github/workflows/ci.yml    # Automated checks
├── CONTRIBUTIONS.md            # Contribution workflow and solo disclosure
├── DEPLOYMENT.md               # Production deployment guide
├── spec.md                     # Product and technical specification
└── README.md
```

## Known limitations and future work

SharePlate is a capstone MVP focused on the core donor → discovery → reservation → collection workflow. The following are not presented as completed features:

- Rules-based personalised recommendations and recipient preference management.
- In-app notification workflows.
- User reporting, moderation screens, and a complete administrator dashboard.
- External email/SMS notifications.
- Cloud image upload and map-based pickup visualisation.
- Payments, delivery dispatch, and real-time chat.
- Automated food-safety checks or certification.

Some supporting database structures and product requirements may exist for future iterations, but a schema or specification alone is not a completed user-facing feature. These items should be prioritised and tested in a future release rather than claimed in the capstone demo.

Other MVP trade-offs include JWT storage in browser session storage and optional location coordinates. The application does not require a recipient to share their location to browse listings.

## Project documentation

- [Product and technical specification](spec.md)
- [Deployment guide](DEPLOYMENT.md)
- [Contribution workflow](CONTRIBUTIONS.md)
- [Six-minute demo script](docs/demo-script.md)
- [Implementation roadmap](docs/implementation-roadmap.md)
- [Local development guide](docs/development.md)
- [Database and Prisma workflow](docs/database.md)
- [Architecture decision: modular monolith](docs/decisions/0001-modular-monolith.md)

## Contributing

Changes are tracked through GitHub issues, focused branches, and pull requests. See [CONTRIBUTIONS.md](CONTRIBUTIONS.md) for the workflow, quality expectations, and project collaboration policy.

This capstone has been maintained as a solo project. Reviews and contributions are represented honestly; no collaborator or peer review is claimed unless it actually took place.

## Project context

SharePlate was developed as a PLP Academy capstone project. It demonstrates full-stack application development, REST API design, relational data modelling, transactional business logic, authentication and authorisation, automated testing, continuous integration, and cloud deployment.

The objective is not only to build a working application, but to demonstrate how a practical community problem can be translated into a usable, testable, and maintainable software solution.
