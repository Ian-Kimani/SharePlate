# SharePlate capstone demo script (6 minutes)

This is a suggested 5–7 minute walkthrough. Demonstrate only features that are merged, deployed,
and working on the day. If a feature is not live, label it as planned rather than implying it works.

## 0:00–0:45 — Problem and purpose

- Introduce SharePlate as a community surplus-food redistribution platform.
- Explain the gap: donors and nearby recipients often lack a shared way to discover available surplus and coordinate collection.
- Connect the solution to SDG 2 (Zero Hunger), SDG 12 (Responsible Consumption and Production), and SDG 11 (Sustainable Cities and Communities).
- State clearly that SharePlate coordinates discovery and collection; it does not certify food safety or provide delivery.

## 0:45–1:30 — Product architecture

- Show the repository and monorepo structure: React/Vite frontend and NestJS modular-monolith API.
- Explain PostgreSQL persistence through Prisma migrations.
- Mention JWT authentication, DTO validation, consistent API errors, Swagger, and CI.
- Briefly show the Prisma schema and the reservation transaction design.

## 1:30–2:45 — Donor journey

- Sign in as a donor demo account.
- Open the donor dashboard.
- Create a food listing with category, whole-number quantity/unit, collection deadline, approximate pickup area, allergen declaration, and private pickup instructions.
- Show the new listing and demonstrate pause/republish/cancel if these actions are live.

## 2:45–4:15 — Recipient journey

- Sign in as a recipient demo account.
- Browse and search available food; filter by category.
- Open a listing and show the approximate pickup area and allergen information.
- Reserve a quantity.
- Open the reservation dashboard and show the confirmed reservation and private pickup instructions.

## 4:15–5:15 — Correctness and privacy

- Explain that public listing responses omit exact pickup instructions and precise coordinates.
- Explain that the reservation allocation uses a conditional database update in the same transaction as reservation creation.
- Show the PostgreSQL-backed test for concurrent requests competing for the last available unit.
- Explain that cancellation restores inventory once, while NO_SHOW does not restore inventory after the deadline.

## 5:15–6:00 — Engineering and next steps

- Show CI checks and the issue/PR workflow.
- Mention tests, deployment documentation, and contribution policy.
- Acknowledge current limitations honestly: no payments, delivery dispatch, external notifications, or automated food-safety verification.
- Close with the expected community benefit: make usable surplus easier to find and collect.

## Demo safety checklist

- Use seeded categories and clearly identified demo accounts only.
- Do not show real people's contact details or private pickup instructions belonging to someone else.
- Do not show production secrets or database connection strings.
- Confirm the API and frontend are reachable before starting.
- Keep a short screen recording or screenshots as a fallback if connectivity fails.
