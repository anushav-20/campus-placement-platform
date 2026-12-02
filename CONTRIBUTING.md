# Contributing

## Workflow

1. Create a branch from `main`: `feat/interview-scheduling`, `fix/...`, `docs/...`.
2. Make your change and run the app locally (`npm run dev` in `backend/` and `frontend/`).
3. Run the migration, register a student and an admin, post a drive and check the eligibility report.
4. Open a pull request using the checklist below.

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/): `feat: ...`, `fix: ...`, `docs: ...`.

## Where does my code go?

| You're adding… | Put it in |
| --- | --- |
| Eligibility or workflow rules | `backend/src/services/` |
| Endpoints | `backend/src/routes/` |
| Auth and roles | `backend/src/middleware/` |
| UI | `frontend/src/` |

## Pull request checklist

- [ ] The app starts and the affected flow works end to end
- [ ] New logic is covered by a test where the project has a test setup, or the PR explains how it was checked
- [ ] No secrets, credentials or real personal data are committed
- [ ] README and `docs/ARCHITECTURE.md` updated if behaviour or structure changed
