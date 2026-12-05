# Contributing to SharePlate

SharePlate is a PLP Academy capstone project. The repository uses issues, short-lived branches,
pull requests, automated checks, and documented review to keep changes traceable.

## Workflow

1. Find or create a GitHub issue describing the change and acceptance criteria.
2. Create a branch from the latest appropriate integration branch:
   - `feat/<short-description>`
   - `fix/<short-description>`
   - `test/<short-description>`
   - `docs/<short-description>`
3. Keep a branch focused on one issue where practical.
4. Implement the smallest complete change and add tests.
5. Run relevant formatting, lint, type-check, tests, and build commands.
6. Open a pull request referencing the issue.
7. Review the complete diff, test behavior, check for secrets, and respond to CI failures.
8. Merge only after required checks and review are complete.

## Commit message examples

- `feat: add donor food listing creation`
- `fix: prevent reservation oversubscription`
- `test: cover reservation cancellation`
- `docs: document local development setup`
- `refactor: extract listing eligibility rules`

## Quality and security expectations

- Do not commit passwords, JWT secrets, database URLs, API keys, or real personal data.
- Enforce authorization in the API; frontend route guards are not security controls.
- Keep exact pickup instructions private.
- Never expose password hashes or sensitive contact information.
- Add tests for business rules, ownership, role restrictions, and error cases.
- Keep database schema changes in Prisma migrations.
- Do not change production databases with development reset commands.
- Do not claim a test, deployment, review, or feature is complete unless it has actually been verified.

## Solo project disclosure

This repository is currently maintained as a solo capstone project. The owner performs and records
self-review honestly. If a peer joins, they should use their own GitHub account, make genuine
contributions, and provide genuine reviews. Do not fabricate collaborators, approvals, commits, or
peer-evaluation evidence.
