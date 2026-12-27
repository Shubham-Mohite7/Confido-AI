# Confido AI Roadmap

This roadmap outlines verified, prioritized direction for Confido AI — not fixed release dates. Track concrete work on [GitHub Issues](https://github.com/prakash-2409/Confido-AI/issues). Discuss significant changes in an issue before opening a PR.

## Milestone 1: Open-Source Foundation

*Owner / Maintainer-led with community docs contributions*

- Finalize repository hygiene: untrack committed dev `.env` files (`docker/.env`, `ml-service/.env`) and confirm license selection (currently MIT in [LICENSE](../LICENSE)).
- Maintain contributor guides ([CONTRIBUTING.md](../CONTRIBUTING.md), [GOVERNANCE.md](../GOVERNANCE.md), [SECURITY.md](../SECURITY.md), [SUPPORT.md](../SUPPORT.md), issue/PR templates, and `.github/CODEOWNERS`).
- Establish consistent GitHub labels and branch protection rules.

## Milestone 2: Developer Experience & Reliability

*Great for external contributors (`good first issue` / `help wanted`)*

- Fix verified Docker Compose default URL mismatches (`CORS_ORIGIN`, `FRONTEND_URL`, `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_ML_URL`) and align `Makefile` ML health check path (`/` instead of `/health`).
- Harmonize Node.js and Python versions across Dockerfiles, CI, and documentation.
- Fix the ML service `/analyze` contract mismatch between `ml-service/app/main.py` and `ml-service/tests/test_ml_service.py`, and restore green CI across backend, frontend, and ML services.
- Provide verified clean-start local setup smoke tests and synthetic seed data.

## Milestone 3: Resume Intelligence

*Suitable for backend & AI/ML contributors*

- Expand resume parsing robustness (PDF/DOCX edge cases) using synthetic fixtures.
- Add regression tests for skill extraction, semantic matching, and evidence grounding (`claim`, `proof`, `verdict`), including empty and adversarial inputs.
- Document prompt injection defenses and deterministic vs. LLM fallback behavior.

## Milestone 4: Recruiter & Candidate Workflows

*Suitable for frontend & full-stack contributors*

- Audit and polish loading, empty, and error states across dashboard routes (`frontend/src/app/dashboard/`).
- Improve accessibility (keyboard navigation, form labels, contrast) and responsive layouts.
- Strengthen API validation, pagination, and structured error handling in backend routes.

## Milestone 5: Assessment & Interview Integrity

*Requires maintainer architectural review for new signals*

- Improve session recovery, error handling, and event timeline reliability for interview flows.
- Reduce false positives and ensure all integrity signals remain transparent and human-reviewable.
- No pseudoscientific assessments (no inferring honesty, intelligence, or personality from facial expressions or gaze).

## Milestone 6: Production Security & Deployment

*Maintainer-led*

- Pin GitHub Actions by version/SHA and enforce blocking vulnerability and secret scans.
- Audit authorization boundaries, multi-tenant isolation, upload validation, and data retention controls.
- Evaluate future infrastructure proposals (e.g., PostgreSQL + pgvector migration, background job queues with idempotency) only with concrete benchmarks, migration plans, and rollback strategies.

## Guiding Principles

No automatic hiring or rejection decisions, no real candidate data in the repository, and no unvalidated scoring claims. Prefer reliable, well-tested workflows over speculative prototypes.
