# Governance

Confido AI uses a simple, **maintainer-led** governance model appropriate for an early-stage open-source project.

## Project Owner / Maintainer

- **Current Owner:** Prakash Raj (`@prakash-2409`)

The project owner retains final authority over:

- System architecture and database decisions
- Release versioning and publication
- Security advisories and vulnerability handling
- Product direction and responsible AI boundaries
- Breaking API or schema changes
- Licensing and repository settings

## Contributor Roles

| Role | Description |
| --- | --- |
| **Contributor** | Anyone who submits issues, documentation updates, tests, bug fixes, or feature pull requests. |
| **Trusted Contributor** | Regular contributors with a track record of well-scoped, well-tested pull requests who may be invited to help review issues and PRs. |
| **Maintainer** | The project owner (and any future maintainers explicitly designated by the owner) with merge and release authority. |

## Decision Process

- **Small fixes & docs:** Submit a focused pull request directly against `main`.
- **Features, refactors, & API changes:** Open an issue first to align on scope and design before writing significant code.
- **Architectural or breaking changes:** Require explicit maintainer approval and a clear migration/rollback plan.
- **Responsible AI & ethics:** Features that introduce automated hiring/rejection decisions or pseudoscientific candidate scoring (such as inferring honesty, intelligence, or personality from facial expressions or gaze) will not be accepted.

## Updating Governance

As the community grows, this model may evolve to include additional maintainers and documented review guidelines. Changes to this file require project owner approval.
