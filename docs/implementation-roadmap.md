# SharePlate — Implementation Roadmap

This roadmap maps the product specification to the GitHub issue backlog. Issues are the execution source of truth; this document groups them into delivery milestones.

## Phase 0 — Product decisions and specification
- [ ] [#16 Resolve open product decisions](https://github.com/Ian-Kimani/SharePlate/issues/16)
- [ ] Review [PR #15: product specification and architecture decision](https://github.com/Ian-Kimani/SharePlate/pull/15)

**Exit criteria:** quantity model, reservation policy/expiry, pickup privacy, location behavior, image strategy, and organization model are agreed. spec.md is accepted before schema migrations begin.

## Milestone 1 — Foundation
- [ ] [#1 Monorepo and workspace tooling](https://github.com/Ian-Kimani/SharePlate/issues/1)
- [ ] [#2 NestJS API shell](https://github.com/Ian-Kimani/SharePlate/issues/2)
- [ ] [#3 React web shell](https://github.com/Ian-Kimani/SharePlate/issues/3)
- [ ] [#4 PostgreSQL and Prisma migration baseline](https://github.com/Ian-Kimani/SharePlate/issues/4)
- [ ] [#5 Validation, error contract, and Swagger](https://github.com/Ian-Kimani/SharePlate/issues/5)
- [ ] [#6 CI and safe environment configuration](https://github.com/Ian-Kimani/SharePlate/issues/6)

## Milestone 2 — Identity and organization
- [ ] [#7 Identity, profiles, and organization membership](https://github.com/Ian-Kimani/SharePlate/issues/7)

## Milestone 3 — Food marketplace
- [ ] [#8 Food listing lifecycle and pickup windows](https://github.com/Ian-Kimani/SharePlate/issues/8)
- [ ] [#9 Recipient discovery and listing search](https://github.com/Ian-Kimani/SharePlate/issues/9)
- [ ] [#28 Public landing, discovery UI, and listing details](https://github.com/Ian-Kimani/SharePlate/issues/28)
- [ ] [#29 Donor dashboard and listing management UI](https://github.com/Ian-Kimani/SharePlate/issues/29)

## Milestone 4 — Reservations and collection
- [ ] [#10 Concurrency-safe reservations](https://github.com/Ian-Kimani/SharePlate/issues/10)
- [ ] [#11 Pickup coordination and outcome history](https://github.com/Ian-Kimani/SharePlate/issues/11)
- [ ] [#30 Recipient reservation and collection experience](https://github.com/Ian-Kimani/SharePlate/issues/30)
- [ ] [#33 In-app notifications](https://github.com/Ian-Kimani/SharePlate/issues/33)

## Milestone 5 — Advanced feature
- [ ] [#31 Recipient preferences and allergen exclusions](https://github.com/Ian-Kimani/SharePlate/issues/31)
- [ ] [#14 Explainable smart food matching](https://github.com/Ian-Kimani/SharePlate/issues/14)

## Milestone 6 — Governance and insights
- [ ] [#12 Moderation reports and auditable admin actions](https://github.com/Ian-Kimani/SharePlate/issues/12)
- [ ] [#13 Privacy-safe operational analytics](https://github.com/Ian-Kimani/SharePlate/issues/13)

## Milestone 7 — Quality and release
- [ ] [#36 Backend unit tests](https://github.com/Ian-Kimani/SharePlate/issues/36)
- [ ] [#37 API end-to-end tests](https://github.com/Ian-Kimani/SharePlate/issues/37)
- [ ] [#38 Frontend component and user-flow tests](https://github.com/Ian-Kimani/SharePlate/issues/38)
- [ ] [#39 GitHub Actions CI quality gates](https://github.com/Ian-Kimani/SharePlate/issues/39)
- [ ] [#40 Production deployment and verification](https://github.com/Ian-Kimani/SharePlate/issues/40)
- [ ] [#41 Capstone documentation and demo](https://github.com/Ian-Kimani/SharePlate/issues/41)

## Dependency notes
- Do not start #4 schema migrations until #16 closes the product decisions that affect data types and reservation semantics.
- #7 depends on the API shell, database, validation, and configuration.
- #8 depends on identity and organization ownership.
- #9 depends on listing eligibility rules from #8.
- #10 depends on listing and identity rules; concurrency safety must be proven against PostgreSQL.
- #11 and #30 depend on reservation lifecycle decisions and implementation.
- #14 depends on listing eligibility, discovery, reservation revalidation, and #31 preferences.
- #12 and #13 depend on identity, listings, and recorded outcomes.
- #36–#39 should be developed alongside the features, not postponed until the end.
- #40 is blocked until the P0 flows and CI are stable.
- #41 is finalized after deployment and screenshot capture.

## Git workflow
1. Create a short-lived branch from updated main.
2. Implement only the issue's scope.
3. Add/update tests and docs.
4. Run relevant checks.
5. Open a focused PR with Closes #N.
6. Review the diff and test evidence.
7. Merge only after checks pass and any required genuine review is complete.

For this solo project, document self-review honestly. Do not claim an independent approval unless a real collaborator supplied it.