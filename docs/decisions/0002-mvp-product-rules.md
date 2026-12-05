# ADR 0002: MVP reservation, quantity, privacy, and ownership rules

- **Status:** Accepted
- **Date:** 2026-12-05
- **Decision owners:** SharePlate capstone project

## Context

The product specification contained unresolved alternatives that affect the database schema, reservation concurrency, privacy boundaries, and organization model. These decisions must be stable before the first Prisma migration is designed.

## Decisions

1. **Integer inventory:** listing and reservation quantities are positive integers. Every listing has a required unit label such as portions, bags, or boxes. Fractional quantities and unit conversion are deferred.
2. **Immediate confirmation:** a successful reservation is immediately CONFIRMED. The inventory decrement and reservation insert must occur in one database transaction or equivalent atomic operation.
3. **No reservation hold expiry:** the MVP has no timed reservation hold, reservation expiry timestamp, or background expiry worker. Listings stop accepting new reservations at their collection deadline. Existing confirmed reservations remain confirmed until cancelled, collected, or marked NO_SHOW.
4. **No-show handling:** an authorized donor or administrator may mark a confirmed reservation NO_SHOW only after the listing's collection deadline. COLLECTED, CANCELLED, and NO_SHOW are terminal outcomes. A no-show does not restore inventory.
5. **Pickup privacy:** public listing responses expose only an approximate pickup area. Exact pickup instructions are returned only to the donor/authorized organization owner and the recipient with a confirmed reservation.
6. **Optional location:** donors may enter an approximate area and optionally coordinates. Browser geolocation is not mandatory. Distance ranking is used only when valid coordinates are available; otherwise discovery uses non-location ranking.
7. **Optional images:** listing images are optional. The listing workflow must work without an image provider. Cloudinary may be integrated only when credentials/configuration are available.
8. **Simple organization ownership:** one Organization record has one owner. Each account has one primary role (DONOR, RECIPIENT, or ADMIN). Multi-member organization access and multi-role accounts are deferred.

## Consequences

- Prisma uses integer fields for listing and reservation quantities, and a required unit label on listings.
- Reservation status enum includes CONFIRMED, COLLECTED, CANCELLED, and NO_SHOW; it does not include PENDING or EXPIRED.
- Reservation creation/cancellation must be concurrency-safe and idempotent with respect to inventory restoration.
- Exact pickup instructions must be protected at the service/API response layer, not merely hidden in the frontend.
- Listing deadline eligibility is checked on every reservation attempt. Existing reservations are not automatically expired by a worker.
- Location, image upload, multi-role accounts, and organization memberships are optional or deferred, not prerequisites for the core workflow.

## Reconsideration

Any change to these rules requires an issue describing the product reason, impact on the schema/API, migration implications, and updated tests before implementation.
