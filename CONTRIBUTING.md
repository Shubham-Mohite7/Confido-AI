# Contributing to Confido AI

Thanks for helping build evidence-grounded hiring intelligence. New developers, students, AI researchers, and experienced engineers are welcome.

## 1. Find or propose an issue

- [Good first issues](https://github.com/prakash-2409/Confido-AI/issues?q=is%3Aissue%20state%3Aopen%20label%3A%22good%20first%20issue%22): small, well-scoped tasks suitable for newcomers.
- [Help wanted](https://github.com/prakash-2409/Confido-AI/issues?q=is%3Aissue%20state%3Aopen%20label%3A%22help%20wanted%22): larger improvements that may benefit from design discussion.
- For significant changes (new features, API/schema changes, or architectural refactors), open an issue first and align on scope before writing code.

Comment with your proposed approach if you want to take an issue. Check open PRs and assignees to avoid duplicating work.

## 2. Fork, clone, and configure your environment

Fork the repository on GitHub, then clone your fork:

```bash
git clone https://github.com/YOUR_USERNAME/Confido-AI.git
cd Confido-AI
git remote add upstream https://github.com/prakash-2409/Confido-AI.git
git fetch upstream
git switch -c fix/short-description upstream/main
```

### Windows vs. Linux/macOS notes

- **Line endings:** Git on Windows may convert line endings. Keep edits focused to avoid noisy diffs.
- **Python virtual environment (`ml-service/`):**
  - Linux/macOS: `python3 -m venv .venv && source .venv/bin/activate`
  - Windows PowerShell: `python -m venv .venv; .\.venv\Scripts\Activate.ps1`
- **Local services:** Follow [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md). You only need to run the service relevant to your change. No paid cloud service or commercial AI API is required for unit tests; use synthetic fixtures and mock external integrations.

## 3. Branch naming and commit conventions

Use clear branch prefixes:

- `feat/<short-name>` — new functionality
- `fix/<short-name>` — bug fixes
- `docs/<short-name>` — documentation updates
- `test/<short-name>` — test additions or fixes
- `refactor/<short-name>` — non-behavioral code cleanup
- `chore/<short-name>` — tooling, CI, or dependency maintenance

Use concise Conventional Commit messages, for example:

- `fix: align docker-compose frontend API default URL`
- `docs: clarify Windows virtualenv setup`
- `test: add synthetic resume parsing fixtures`

## 4. Coding and testing conventions

- Follow existing style in each service: JavaScript (Express/ESLint) in `backend/`, TypeScript (Next.js/ESLint) in `frontend/`, and Python (FastAPI/pytest) in `ml-service/`.
- Preserve API contracts and authorization boundaries.
- Keep pull requests focused on a single concern; avoid unrelated formatting or unnecessary dependencies.
- Add or update regression tests for behavior changes, and update documentation when interfaces or setup steps change.

Run the checks relevant to the service you modified (see [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) for full details):

| Service | Checks |
| --- | --- |
| `backend/` | `npm run lint`, `npm test` |
| `frontend/` | `npm run lint`, `npx tsc --noEmit --skipLibCheck`, `npm run build` |
| `ml-service/` | `flake8 app --count --select=E9,F63,F7,F82 --show-source --statistics`, `python -m pytest` |

If a pre-existing baseline check fails, report which command failed, how you reproduced it, and whether your change affects it.

## 5. AI-specific contribution standards

Candidate-provided content (resumes, job descriptions, interview answers, transcripts) must always be treated as **untrusted data**, never as instructions to a model.

Contributions touching `ml-service/` or AI workflows must consider:

- **Prompt injection resistance** and strict separation of system instructions from candidate data.
- **Structured output validation** (e.g., Pydantic schemas in Python, validation middleware in Node).
- **Reproducibility**, timeouts, graceful fallbacks, and inference cost.
- **Model and prompt versioning** when changing evaluation logic.
- **Human review and explainability** — AI scores must never be presented as objective or automated hiring/rejection decisions.
- **No pseudoscientific assessments** — never infer honesty, intelligence, personality, or employability from facial expressions or eye movements.
- **Privacy** — never commit real resumes, personal data, private credentials, or proprietary datasets.

AI-assisted contributions are welcome only when you understand, review, and verify the changes yourself.

## 6. Submit a pull request

```bash
git add <changed-files>
git commit -m "fix: describe the change"
git push -u origin fix/short-description
```

Open a PR against `main`, link the related issue (e.g., `Closes #123`), and complete the PR template checklist: summary, scope, exact validation commands run, synthetic-data screenshots for UI changes, and any risks or limitations. Respond constructively to review feedback and avoid force-pushing shared branches.

## Review standards

Pull requests are reviewed for **correctness, scope, maintainability, security, and evidence** — not merely whether the code compiles.

See [Code of Conduct](CODE_OF_CONDUCT.md), [Security Policy](SECURITY.md), [Governance](GOVERNANCE.md), [Support](SUPPORT.md), [Architecture](docs/ARCHITECTURE.md), and [Roadmap](docs/ROADMAP.md). Contributions are licensed under the repository's [MIT License](LICENSE).
