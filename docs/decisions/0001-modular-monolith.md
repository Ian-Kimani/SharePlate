# ADR 0001: Modular monolith for the SharePlate capstone

- **Status:** Proposed
- **Date:** 2026-12-05

## Context

SharePlate is a time-boxed PLP Academy capstone currently being implemented by one learner. The application has several related business domains: authentication, users, organizations, listings, reservations, recommendations, notifications, reports, and administration.

## Decision

Use one NestJS application organized into feature modules (a modular monolith), with one PostgreSQL database managed through Prisma.

## Alternatives considered

- **Microservices:** introduce deployment, network, observability, and data-consistency complexity that is not justified by the capstone's scale or timeline.
- **Unstructured monolith:** faster initially but makes domain boundaries and testing harder to maintain.

## Consequences

- Domain boundaries remain visible in modules and service interfaces.
- Transactions across listing and reservation data are straightforward.
- Local development and deployment remain simple.
- Modules must avoid circular dependencies and direct cross-module database access where service APIs are more appropriate.
- If the product grows, modules can be extracted later based on demonstrated scaling or ownership needs, not speculation.
