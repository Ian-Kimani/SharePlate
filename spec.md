# SharePlate — Product & Technical Specification

**Status:** Approved baseline — implementation in progress  
**Project:** PLP Academy Capstone  
**Product:** SharePlate  
**Tagline:** Share surplus. Reduce waste. Feed communities.  
**Repository:** https://github.com/Ian-Kimani/SharePlate

---

## 1. Product summary

SharePlate is a community food-redistribution platform that helps food donors publish surplus food and helps recipients discover, reserve, and collect it. Donors may include restaurants, supermarkets, bakeries, hotels, households, and community organizations. Recipients may be individuals or community organizations.

The platform coordinates discovery and collection; it does not certify food as safe, guarantee donor claims, provide delivery, or replace local food-safety requirements.

### Problem

Usable surplus food can be difficult to redistribute because donors and potential recipients lack a shared, discoverable process. At the same time, people and community organizations may not know where or when surplus food is available.

### Product outcome

Provide a trusted, accessible workflow to publish surplus food, discover suitable listings, reserve quantities without oversubscription, and record collection.

### SDG alignment

- **SDG 2 — Zero Hunger:** improve discoverability of available surplus food.
- **SDG 12 — Responsible Consumption and Production:** support redistribution rather than avoidable disposal.
- **SDG 11 — Sustainable Cities and Communities:** strengthen local community coordination.

SharePlate may report platform activity (for example, portions listed or collected) but must not claim that a portion equals a meal or that platform activity proves a reduction in hunger or emissions. Impact metrics must be clearly defined and sourced from recorded platform events.

---

## 2. Goals and non-goals

### Goals

1. Provide role-aware registration and authentication.
2. Allow donors to create and manage food listings.
3. Allow recipients to search, filter, and view eligible listings.
4. Allow recipients to reserve a quantity safely.
5. Prevent reservations from exceeding available inventory, including concurrent requests.
6. Provide a transparent reservation and collection lifecycle.
7. Provide a rules-based, explainable recommendation feature.
8. Provide basic moderation, reporting, and admin oversight.
9. Deliver a responsive, accessible interface.
10. Demonstrate modular backend design, GitHub collaboration practices, meaningful tests, CI, deployment, and documentation.

### Non-goals for the capstone MVP

- Payments, pricing, or monetization.
- Delivery dispatch, route optimization, or courier tracking.
- Real-time chat.
- Native Android/iOS applications.
- External AI/LLM-based recommendations.
- Automated food-safety certification or guarantees.
- Complex multi-warehouse inventory.
- SMS/email delivery unless time and credentials permit.
- Public exposure of private residential pickup addresses.

---

## 3. Users and roles

### Donor

A registered user who publishes food for redistribution. A donor may be an individual or may act on behalf of an organization.

Capabilities:
- Manage own profile and organization profile where applicable.
- Create, edit, publish, pause/cancel eligible listings.
- View reservations against own listings.
- Confirm or record collection using the agreed handover flow.
- View donation history and basic activity.

Authorization:
- A donor may only modify listings they own or are explicitly authorized to manage.
- A donor cannot reserve their own listing.
- A donor cannot access admin functions.

### Recipient

A registered user who discovers and reserves food.

Capabilities:
- Browse and search public eligible listings.
- Filter by category and relevant attributes.
- View listing details and approximate pickup area.
- Reserve a quantity.
- View and cancel eligible reservations.
- View pickup instructions after an eligible reservation is confirmed.
- Manage dietary/allergen exclusions and category preferences.
- View recommendations and reservation history.

Authorization:
- A recipient may only view/manage their own reservations.
- A recipient cannot manage another user's listing.
- A recipient cannot access admin functions.

### Administrator

A trusted platform operator.

Capabilities:
- View dashboard counts and recent activity.
- View and manage user account status.
- Review reported listings and users.
- Moderate listings.
- View reservations and platform-level activity.
- Manage categories if included in the agreed MVP.

Authorization:
- Every admin endpoint must enforce server-side role authorization.
- Public registration must never allow a caller to choose the ADMIN role.
- Admin actions should be auditable where practical.

### Solo capstone delivery note

The implementation is currently planned as a solo-owned project. Use issues, feature branches, PRs, CI, and documented self-review. Do not fabricate a second contributor or reviewer. If a genuine peer is available, request a real review; otherwise disclose the solo workflow honestly in the contribution log and peer-evaluation context.

---

## 4. Core user journeys

### 4.1 Donor publishes food

1. Donor registers/logs in.
2. Donor completes a basic profile and optional organization profile.
3. Donor opens the create-listing form.
4. Donor enters title, description, category, quantity/unit, collection deadline, pickup area, storage guidance, and allergen information.
5. Server validates the listing and ownership.
6. Listing becomes AVAILABLE if it passes validation.
7. Listing appears in discovery.
8. Donor can view reservations and remaining quantity.

### 4.2 Recipient discovers and reserves food

1. Recipient registers/logs in.
2. Recipient browses or searches available listings.
3. Recipient opens a listing and reviews donor, quantity, deadline, allergens, and pickup area.
4. Recipient requests a positive quantity.
5. Server validates eligibility and atomically reserves inventory.
6. Recipient receives a reservation reference and sees reservation status.
7. Authorized pickup instructions are revealed according to the collection workflow.
8. Donor and recipient complete the handover.
9. Collection is recorded and listing/reservation states are updated.

### 4.3 Recipient cancels

1. Recipient opens an eligible reservation.
2. Recipient requests cancellation.
3. Server validates ownership and current state.
4. Reservation changes to CANCELLED.
5. Held inventory is released exactly once if the reservation had reduced available quantity.
6. Donor and recipient receive in-app notifications.

### 4.4 Admin moderates a report

1. User submits a report with reason and optional details.
2. Admin views pending reports.
3. Admin reviews the referenced listing/user.
4. Admin records an outcome and may hide/cancel a listing or suspend an account.
5. The action and actor are recorded where practical.

---

## 5. Functional requirements

### FR-01 Authentication and account management

- Register with name, email, password, and an allowed non-admin role.
- Login and receive a signed JWT.
- Retrieve the authenticated user's profile.
- Update permitted profile fields.
- Hash passwords using bcrypt or a comparable password-hashing algorithm.
- Never return password hashes.
- Validate and normalize email addresses.
- Prevent duplicate email registration.
- Protect private endpoints with JWT authentication.

### FR-02 Organizations

- A donor may create/manage an organization profile.
- Organization type may include restaurant, supermarket, bakery, hotel, household/community group, or other.
- Organization ownership must be enforced.
- Organization contact details must not be exposed unnecessarily.

### FR-03 Categories

- Provide seeded categories such as bakery, produce, prepared meals, pantry, dairy, and other.
- Categories are managed by the server/admin.
- Listing category references must be valid.

### FR-04 Food listings

A listing should include:
- Donor and optional organization.
- Title and description.
- Category.
- Optional image URL.
- Quantity available and unit.
- Optional preparation time/date where relevant.
- Optional best-before information where relevant.
- Mandatory collection deadline.
- Pickup area/address and optional coordinates.
- Storage instructions.
- Allergen declaration (including an explicit unknown/not-provided state).
- Status and timestamps.

Rules:
- Quantity must be a positive integer; fractional quantities are not supported in the MVP.
- Quantity unit is a required, human-readable label (for example portions, bags, or boxes).
- Collection deadline must be in the future when publishing.
- Only the owner/authorized donor may edit or cancel a listing.
- A listing with no available quantity cannot accept a new reservation.
- A cancelled or expired listing cannot accept a reservation.
- Public views show only an approximate pickup area. Exact pickup instructions are returned only to the donor/authorized organization owner and the recipient whose reservation is CONFIRMED.
- The system must not imply that missing allergen information means allergen-free.

### FR-05 Discovery and search

- Browse eligible listings.
- Search title and description.
- Filter by category and status/availability.
- Sort by newest and optionally deadline/distance.
- Paginate results on the server.
- Exclude expired, cancelled, and fully unavailable listings from the default available feed.
- Return consistent pagination metadata.

### FR-06 Reservations and inventory

Reservation states:
- **CONFIRMED:** inventory has been reserved and awaits collection.
- **COLLECTED:** handover has been recorded.
- **CANCELLED:** reservation was cancelled and any held inventory released.
- **NO_SHOW:** the recipient did not collect; an authorized donor/admin records this after the listing collection deadline. This does not restore inventory.

For the MVP, a successful reservation immediately becomes CONFIRMED. A separate PENDING state is not used.

Rules:
- Only authenticated, active recipients may reserve.
- Quantity must be a positive integer; each listing has a required unit label.
- Recipient cannot reserve their own listing.
- Listing must be AVAILABLE and before its collection deadline.
- Reservation quantity cannot exceed current available quantity.
- Inventory decrement and reservation creation must be atomic.
- Concurrent requests must not oversubscribe inventory.
- Cancellation must be idempotent or reject repeated transitions without restoring inventory twice.
- Collection can only be recorded for a CONFIRMED reservation by an authorized donor/admin or the agreed participant workflow.
- Marking a reservation NO_SHOW does not restore inventory. The reserved quantity remains consumed because the collection window has passed.
- Every transition must validate the previous state.

### FR-07 Smart food matching (advanced feature)

Implement a deterministic, explainable recommendation engine. It is a rules-based algorithm, not an AI claim.

Candidate listings must first pass eligibility checks:
- AVAILABLE.
- Positive available quantity.
- Collection deadline has not passed.
- Not cancelled or expired.
- Not owned by the recipient.
- Allergen exclusion rules are respected.

Ranking signals may include:
- Category preference match.
- Distance when both parties have valid coordinates and the recipient has allowed location use.
- Collection deadline/urgency.
- Quantity suitability.

Return a score and human-readable reason(s), for example:
- "Matches your preferred produce category."
- "Within your selected pickup radius."
- "Available for collection today."

Safety rule:
- If allergen data is unknown, do not label the listing safe for a recipient with relevant exclusions. Prefer excluding it from matching or mark compatibility as unknown with a clear warning, according to the final product decision. Never infer safety from missing data.

The scoring function must be pure/testable and its weights documented. Recommendations are advisory and must not conceal listing information.

### FR-08 Notifications

Provide in-app notifications for:
- Reservation created.
- Reservation cancelled.
- Collection recorded.
- Listing approaching collection deadline where practical.
- Reservation marked NO_SHOW by an authorized donor/admin after the collection deadline.
- New reservation received by donor.
- Report/moderation outcome where appropriate.

Users may list notifications and mark them read. Notification failure must not silently undo a successfully committed reservation.

### FR-09 Reports and moderation

- Authenticated users may report a listing or account.
- A report requires a reason and may include details.
- Admins may list/review reports.
- Admins may hide/cancel a listing or suspend a user with a recorded reason.
- Non-admin users cannot moderate reports.
- Prevent users from changing another user's report.

### FR-10 Dashboard and impact analytics

Donor dashboard:
- Active listings.
- Remaining available quantity.
- Reservations.
- Completed collections.

Recipient dashboard:
- Active reservations.
- Upcoming collection deadlines.
- Reservation history.
- Recommended listings.

Admin dashboard:
- User counts by role/status.
- Listing counts by status.
- Reservations by status.
- Completed collections.
- Recent reports.

Use actual database records. Seeded demo records must be identified as demo data. Define any impact metric precisely (for example, quantity recorded as collected) and do not equate it automatically to meals, people fed, or emissions avoided.

---

## 6. Data model proposal

Use PostgreSQL and Prisma. The MVP decisions below are approved and are the source of truth for schema design.

### User
- id (UUID)
- name
- email (unique)
- passwordHash
- phone (optional)
- role (DONOR, RECIPIENT, ADMIN)
- isActive
- createdAt / updatedAt

### Organization
- id (UUID)
- ownerId (User relation; required)
- name
- description (optional)
- organizationType
- contactEmail / contactPhone (optional)
- address or pickup-area description
- latitude / longitude (optional)
- createdAt / updatedAt

A user has one primary role (DONOR, RECIPIENT, or ADMIN) in the MVP. An organization has one owner; do not implement multi-member organization membership or multi-role accounts in this release.

### Category
- id
- name (unique)
- description (optional)
- createdAt

### FoodListing
- id (UUID)
- donorId (User relation)
- organizationId (optional relation)
- categoryId (Category relation)
- title
- description
- imageUrl (optional)
- quantityAvailable (positive integer)
- quantityUnit (required label)
- preparedAt (optional)
- bestBeforeAt (optional)
- collectionDeadline
- pickupArea
- privatePickupInstructions (restricted field)
- pickupLatitude / pickupLongitude (optional)
- storageInstructions (optional)
- allergenInfoStatus (DECLARED, NONE_DECLARED, UNKNOWN — finalize wording carefully)
- allergens (normalized relation or string array; choose based on query needs)
- status (AVAILABLE, PAUSED, FULLY_RESERVED, COMPLETED, EXPIRED, CANCELLED)
- createdAt / updatedAt

### Reservation
- id (UUID)
- listingId
- recipientId
- quantity (positive integer)
- status (CONFIRMED, COLLECTED, CANCELLED, NO_SHOW)
- reservationCode (unique, non-guessable)
- reservedAt
- collectedAt (optional)
- cancelledAt (optional)
- noShowAt (optional)
- createdAt / updatedAt

### UserPreference
- id
- userId (unique)
- preferredCategories (relation or array)
- excludedAllergens (relation or array)
- preferredRadiusKm (optional)
- createdAt / updatedAt

### Report
- id
- reporterId
- listingId (optional)
- reportedUserId (optional)
- reason
- description (optional)
- status (OPEN, UNDER_REVIEW, RESOLVED, DISMISSED)
- reviewedById (optional)
- resolutionNote (optional)
- createdAt / updatedAt

### Notification
- id
- userId
- title
- message
- type
- isRead
- createdAt

### AuditLog (recommended)
- id
- actorId
- action
- targetType
- targetId
- metadata (JSON)
- createdAt

### Data integrity requirements

- Use UUIDs for externally exposed identifiers where practical.
- Add indexes for listing status/category/deadline, donorId, recipientId, and reservation listing/status.
- Enforce foreign keys and deliberate delete behavior.
- Avoid deleting historical reservations when a listing/user is deactivated.
- Ensure quantity updates are transaction-safe.
- Store listing and reservation quantities as integers; validate positive values at the API boundary and in the database where practical.
- Never store private pickup instructions in a response returned to unauthenticated users.

---

## 7. Reservation lifecycle and concurrency design

Approved MVP state flow:

- `CONFIRMED → COLLECTED`
- `CONFIRMED → CANCELLED`
- `CONFIRMED → NO_SHOW` (only an authorized donor or administrator, after the listing collection deadline)

All three destination states are terminal. There is no PENDING state, timed hold, reservation expiry timestamp, or background expiry job in the MVP. A reservation is confirmed immediately when inventory is successfully reserved. Existing confirmed reservations remain confirmed until cancelled, collected, or marked NO_SHOW by an authorized donor/admin after the deadline.

Listing availability is determined independently from reservation state: a listing stops accepting new reservations at its collection deadline, when cancelled, or when available quantity reaches zero. The listing's status must reflect availability without automatically expiring existing confirmed reservations.

Reservation creation must use a database-safe strategy. Acceptable approaches include:
1. A conditional atomic update that decrements quantity only when sufficient quantity remains, combined with reservation creation in one transaction; or
2. A transaction with an appropriate row lock/isolation strategy supported by the selected database.

A naive sequence of "read quantity, compare in application code, then update" is not sufficient.

The implementation must handle transaction rollback if reservation creation fails after inventory is decremented.

Cancellation must restore quantity only when the previous state was CONFIRMED, and only once. NO_SHOW and COLLECTED do not restore inventory.

Write unit tests for business rules and e2e/integration tests against an isolated PostgreSQL test database for actual persistence/concurrency behavior.

---

## 8. API contract proposal

Use REST, JSON, and a consistent prefix: `/api/v1`.

### Auth
- POST `/auth/register`
- POST `/auth/login`
- GET `/auth/me`

### Users and preferences
- GET `/users/me`
- PATCH `/users/me`
- GET `/users/me/preferences`
- PUT `/users/me/preferences`

### Organizations
- POST `/organizations`
- GET `/organizations/:id`
- PATCH `/organizations/:id`

### Categories
- GET `/categories`
- POST `/categories` (admin)
- PATCH `/categories/:id` (admin)

### Food listings
- POST `/food-listings`
- GET `/food-listings`
- GET `/food-listings/mine`
- GET `/food-listings/:id`
- PATCH `/food-listings/:id`
- DELETE `/food-listings/:id` (soft cancel preferred)

### Reservations
- POST `/reservations`
- GET `/reservations/mine`
- GET `/reservations/:id`
- PATCH `/reservations/:id/cancel`
- PATCH `/reservations/:id/collect`
- PATCH `/reservations/:id/no-show` (authorized donor/admin after the collection deadline)
- GET `/food-listings/:id/reservations` (listing owner/admin)

### Recommendations
- GET `/recommendations`

### Notifications
- GET `/notifications`
- PATCH `/notifications/:id/read`
- PATCH `/notifications/read-all`

### Reports
- POST `/reports`
- GET `/admin/reports`
- PATCH `/admin/reports/:id`

### Admin and analytics
- GET `/admin/dashboard`
- GET `/admin/users`
- PATCH `/admin/users/:id/status`
- GET `/admin/listings`
- PATCH `/admin/listings/:id/moderation`
- GET `/admin/reservations`

Exact response envelopes, query parameter names, pagination shape, error format, and DTO fields must be recorded in Swagger and kept consistent between client and API.

Do not expose arbitrary user IDs/roles as trusted request input. Derive the authenticated identity and role from the verified JWT.

---

## 9. Frontend information architecture

### Public
- Landing page.
- Food discovery.
- Listing details.
- Login.
- Registration.
- About / How it works.

### Donor
- Donor dashboard.
- Create/edit listing.
- My listings.
- Listing reservation management.
- Donation history.
- Profile/organization settings.

### Recipient
- Recipient dashboard.
- Browse food.
- Recommendations.
- Listing details and reservation.
- My reservations.
- Reservation details.
- Notifications.
- Preferences/profile.

### Admin
- Admin dashboard.
- User management.
- Listing moderation.
- Reservation overview.
- Reports.
- Analytics.

Design direction:
- Welcoming, community-centered, clean.
- Natural green accent with warm neutral surfaces.
- Strong food imagery without making imagery more important than listing information.
- Consistent typography, spacing, buttons, form states, and responsive cards.
- Accessible contrast, keyboard navigation, labels, and focus states.
- No dead buttons, fake metrics, or placeholder flows in the final demo.
- Provide loading, error, empty, and success states.

---

## 10. Technical architecture

### Monorepo layout

```text
SharePlate/
├── apps/
│   ├── api/
│   │   ├── prisma/
│   │   ├── src/
│   │   └── test/
│   └── web/
│       └── src/
├── docs/
│   ├── decisions/
│   └── demo/
├── .github/workflows/
├── spec.md
├── README.md
├── DEPLOYMENT.md
└── CONTRIBUTIONS.md
```

Use modular monolith architecture. Do not split into microservices for this capstone.

### Backend principles
- Controllers handle transport concerns only.
- Services own business rules.
- DTOs validate incoming requests.
- Guards handle authentication/authorization.
- Prisma access is injected through a PrismaService.
- Common exceptions and response behavior are consistent.
- Swagger documents public API contracts.
- Configuration is validated at startup.

### Frontend principles
- Separate feature UI from shared components.
- Keep server state in TanStack Query.
- Keep form state local to forms.
- Centralize API client and token/session handling.
- Avoid duplicating authorization logic as the only security control.
- Handle API errors consistently.

---

## 11. Security and privacy requirements

- Hash passwords; never store plaintext.
- Never commit secrets or production environment files.
- Validate all request bodies, params, and query values.
- Use JWT guards and role guards on protected endpoints.
- Enforce record ownership in services.
- Never trust client-supplied role or owner identifiers.
- Restrict CORS to configured origins in production.
- Apply rate limiting to authentication and abuse-prone endpoints.
- Use safe error messages without stack traces or secrets.
- Protect private pickup instructions and personal contact details.
- Use non-guessable reservation codes; do not rely on sequential IDs as authorization.
- Avoid logging passwords, tokens, or sensitive pickup information.
- Public listing data should contain only the approximate pickup area; exact pickup instructions are private and must be authorization-checked on every response.
- Admin registration must be provisioned securely outside public registration.
- Image upload must validate type/size and use a trusted storage provider if enabled.

---

## 12. Testing strategy and acceptance

### Backend unit tests
Use Nest TestingModule and mocked PrismaService for service logic:
- Auth registration/login validation.
- Listing creation and ownership.
- Listing deadline and quantity validation.
- Reservation quantity and lifecycle rules.
- Recommendation scoring and exclusions.
- Report authorization and moderation.

### Backend e2e tests
Use Supertest and an isolated test database:
- Registration/login.
- Unauthorized protected endpoint rejection.
- Recipient cannot access admin endpoint.
- Donor creates a listing.
- Recipient discovers a listing.
- Recipient reserves available quantity.
- Excess quantity is rejected.
- Donor cannot reserve own listing.
- Other users cannot modify a listing/reservation.
- Cancellation releases inventory once.
- Expired listing cannot be reserved.
- Concurrent reservation attempts cannot oversubscribe inventory.

### Frontend tests
Use Vitest and React Testing Library:
- Login and registration validation.
- Role-aware navigation.
- Listing card and discovery filters.
- Reservation form validation.
- Reservation status display.
- Protected route behavior.

### Quality gates
- Lint passes.
- Type checks/build pass.
- Unit tests pass.
- E2E tests pass against isolated test services.
- No secrets are committed.
- PR description references an issue.
- Reviewer/self-review checklist is completed honestly.

---

## 13. Deployment plan

### API
- NestJS deployed to Render.
- PostgreSQL production database.
- Build: install dependencies, run `prisma generate`, compile Nest.
- Start: run `prisma migrate deploy`, then start compiled application.
- Never run `prisma migrate dev` in production.
- Configure DATABASE_URL, JWT_SECRET, FRONTEND_URL, and any image-storage credentials through host environment settings.

### Client
- React/Vite deployed to Vercel.
- Configure VITE_API_URL to the deployed API base URL.
- Configure SPA rewrite/fallback for client-side routes.
- Do not expose server-only secrets through VITE_ variables.

### Production acceptance
- API health check works.
- Database connection and migrations succeed.
- CORS allows the deployed frontend only.
- Register/login works.
- Donor can create a listing.
- Recipient can reserve and view it.
- Inventory remains correct after cancellation/collection.
- Admin restrictions work.
- Image storage works if included.
- Deep-link refresh works.
- Responsive layouts are checked.

Deployment is not complete until these flows are tested on the public URLs.

---

## 14. Git and collaboration policy

- `main` is the stable integration branch.
- Never develop directly on `main` after initial repository bootstrap.
- Use short-lived branches: `feature/*`, `fix/*`, `test/*`, `docs/*`, `refactor/*`.
- One focused issue per branch/PR where practical.
- PRs must explain scope, implementation, tests, risks, and screenshots for UI changes.
- Run checks before requesting merge.
- Review the diff and test behavior before merge.
- Use squash merge where appropriate.
- Keep issue, branch, commit, and PR traceability.
- Never fabricate peer review or contributor activity.
- As a solo project, self-review is documented; obtain genuine peer review if a collaborator becomes available.

Suggested commit format:
- `feat: add food listing creation`
- `fix: prevent reservation oversubscription`
- `test: cover reservation cancellation`
- `docs: document local development setup`
- `refactor: extract recommendation scoring`

---

## 15. Non-functional requirements

- **Reliability:** inventory and reservation state must remain consistent.
- **Security:** all authorization is enforced server-side.
- **Usability:** core flows should be understandable without training.
- **Accessibility:** semantic HTML, keyboard support, labels, focus states, and adequate contrast.
- **Performance:** server-side pagination and indexed database queries.
- **Maintainability:** modular code, strict TypeScript, clear naming, tests, and documentation.
- **Portability:** local setup documented; secrets supplied through environment variables.
- **Observability:** useful structured logs and a health endpoint without leaking sensitive data.

---

## 16. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Oversubscribed food | Atomic inventory update and concurrency tests |
| Duplicate cancellation restores stock twice | Validate state transition and update transactionally |
| Unsafe allergen assumptions | Explicit unknown state; never infer allergen-free |
| Private address exposure | Public approximate location; restricted pickup instructions |
| Scope too large for solo capstone | Deliver core donor → discovery → reservation flow first |
| External service credentials unavailable | Keep image upload/map/email integrations optional and provide graceful fallback |
| Inconsistent API/client contracts | Swagger and shared documented DTO/response shapes |
| Fake impact claims | Count recorded activity only and document metric definitions |
| No independent reviewer | Honest self-review; request real peer review if available |

---

## 17. Definition of Done

A feature is done only when:
1. Acceptance criteria are met.
2. Input validation and authorization are implemented.
3. Relevant tests are added and pass.
4. Lint/type/build checks pass.
5. Documentation/API contract is updated.
6. A focused PR exists and references its issue.
7. The diff has been reviewed.
8. Any limitations are documented.
9. No secrets or unrelated changes are included.

A capstone release is done only when the deployed app matches the repository and the critical public user journeys have been verified.

---

## 18. Scope priority

### P0 — Must work
- Authentication and roles.
- Donor profile.
- Create/manage food listings.
- Public discovery/search/filter.
- Reservation creation and inventory safety.
- Reservation cancellation/collection.
- Admin authorization and basic moderation.
- Responsive core UI.
- Unit and e2e tests.
- Production deployment and documentation.

### P1 — Advanced / important
- Smart matching recommendations.
- User preferences.
- In-app notifications.
- Admin analytics.
- Reports.

### P2 — Optional if time permits
- Cloud image upload.
- Map visualization.
- Email notifications.
- Rich audit log.
- Additional analytics.

Do not sacrifice P0 reliability to add P2 integrations.

---

## 19. Open decisions to confirm before implementation

1. Quantity representation: integer portions only, or decimal quantities with units?
2. Reservation policy: immediate confirmation (proposed) or donor approval?
3. Reservation expiry: should confirmed reservations expire automatically after a fixed hold period, or remain until collection deadline?
4. Pickup location: approximate area plus private instructions (proposed).
5. Location matching: optional coordinates and user-selected radius; no forced browser geolocation.
6. Images: optional Cloudinary integration; listing must work without image upload.
7. Recipient account type: individual and organization represented by user role plus optional organization profile, or separate recipient organization model?

Resolve these decisions before schema migrations so the database does not churn unnecessarily.
