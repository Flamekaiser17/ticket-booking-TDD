# Session 03 — CI/CD, Deployment & Documentation

## Entry 1

### User Prompt

```text
We are finalizing our full-stack Event Ticket Booking System ("StagePass") for the Incubyte Software Craftsperson Apprentice assessment.

STRICT PROCESS & GIT RULES:
1. Prompt Logging Rule: Append this exact verbatim user prompt and your full response to `prompts/session-03-cicd-deploy-docs.md` (create this file at root `prompts/` if it does not exist; never summarize or edit).
2. Atomic Commits Rule: Create clean, atomic local commits for each logical step, ending EVERY commit message with two blank lines and:
Co-authored-by: Antigravity AI <antigravity@users.noreply.github.com>
Do NOT run `git push` until I verify.

PHASE 1 — GITHUB ACTIONS CI/CD & PRODUCTION DEPLOYMENT READINESS:
1. Inspect `backend/package.json` and `frontend/package.json` to ensure clean production scripts exist:
   - `backend/`: `"build": "tsc"`, `"start": "node dist/server.js"` (or matching compiled entrypoint), and `"postinstall": "prisma generate"` (or build step running `npx prisma generate && tsc`) so Render builds smoothly without missing Prisma Client types.
   - Ensure `backend/` CORS configuration cleanly supports `FRONTEND_URL` (comma-separated or single origin from env, falling back to `http://localhost:5173` in local dev) so a live Vercel/Render frontend can communicate with the live Render backend without CORS errors.
   - Ensure `backend/.env.example` and `frontend/.env.example` clearly document all required environment variables (`DATABASE_URL`, `JWT_SECRET`, `PORT`, `FRONTEND_URL`, `VITE_API_BASE_URL`).
   Commit (`chore: configure production build scripts and CORS origin handling for deployment`).
2. Create a GitHub Actions CI workflow at `.github/workflows/ci.yml` triggered on `push` and `pull_request` to `main`:
   - Job 1 (`frontend-ci`): Checks out code, sets up Node 20 with npm cache in `frontend/`, runs `npm ci`, `npm test` (Vitest), and `npm run build` (`tsc -b && vite build`).
   - Job 2 (`backend-ci`): Checks out code, sets up Node 20 with npm cache in `backend/`, runs `npm ci`, `npx prisma generate`, `npm run build` (`tsc`), and runs backend tests against a PostgreSQL service container (or unit tests if `DATABASE_URL` is provided via GitHub Secrets).
   Commit (`ci: add GitHub Actions workflow for automated frontend and backend tests and builds`).
3. Verify locally that `backend` (`npm run build`) and `frontend` (`npm test` and `npm run build`) pass with zero errors, and log this prompt + your response in `prompts/session-03-cicd-deploy-docs.md` (`docs: log phase 1 ci-cd and deployment prep prompt`).
```

### Assistant Response

Phase 1 (GitHub Actions CI/CD & Production Deployment Readiness) is complete, verified locally, and committed without pushing.

### What Was Configured

1. **Production Scripts, CORS Origin Handling & Environment Docs**
   - Updated [package.json](file:///d:/EVTBS/backend/package.json) with `"build": "prisma generate && tsc"`, `"start": "node dist/server.js"`, and `"postinstall": "prisma generate"` (alongside existing `"dev"` and `"test"`). Confirmed [package.json](file:///d:/EVTBS/frontend/package.json) already has `"build": "tsc -b && vite build"`, `"preview": "vite preview"`, and `"test": "vitest run"`.
   - Created [cors.ts](file:///d:/EVTBS/backend/src/config/cors.ts) (`parseAllowedOrigins`, `buildCorsOptions`) supporting single or comma-separated `FRONTEND_URL` origins with trailing-slash normalization, falling back to `http://localhost:5173` in local dev and allowing non-browser/Supertest requests without an `Origin` header. Wired it into [app.ts](file:///d:/EVTBS/backend/src/app.ts).
   - Updated [backend/.env.example](file:///d:/EVTBS/backend/.env.example) and [frontend/.env.example](file:///d:/EVTBS/frontend/.env.example) documenting `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `JWT_ACCESS_EXPIRES_IN`, `JWT_REFRESH_EXPIRES_IN`, optional `JWT_SECRET` fallback, `FRONTEND_URL`, `PORT`, and `VITE_API_BASE_URL`.

2. **GitHub Actions CI Workflow**
   - Created [ci.yml](file:///d:/EVTBS/.github/workflows/ci.yml) triggered on `push` and `pull_request` to `main`:
     - **`frontend-ci`**: Node 20 with npm cache (`frontend/package-lock.json`), `npm ci`, `npm test`, and `npm run build`.
     - **`backend-ci`**: PostgreSQL 16 (`postgres:16-alpine`) service container with `pg_isready` health check, Node 20 with npm cache (`backend/package-lock.json`), `npm ci`, `npx prisma generate`, `npx prisma db push`, `npm run build`, and `npm test`.

### Verification Results

- `backend` (`npm run build`): `prisma generate && tsc` exited with code `0`.
- `frontend` (`npm test` + `npm run build`): **5 test files passed, 16 tests passed**, and `tsc -b && vite build` exited with code `0`.

### Local Git Commits Created (Not Pushed)

All commits end with two blank lines and `Co-authored-by: Antigravity AI <antigravity@users.noreply.github.com>`:
- `ed22f90` — `chore: configure production build scripts and CORS origin handling for deployment`
- `5429796` — `ci: add GitHub Actions workflow for automated frontend and backend tests and builds`
- Plus the `docs:` commit adding [session-03-cicd-deploy-docs.md](file:///d:/EVTBS/prompts/session-03-cicd-deploy-docs.md).
