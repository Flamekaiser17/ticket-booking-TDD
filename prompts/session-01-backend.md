# Session 01 — Backend Setup

## Entry 1

### User Prompt

```text
You are building the backend for an "Event Ticket Booking System" TDD Kata for an Incubyte assessment.
Do NOT set up or rely on any local PostgreSQL database. Use a cloud PostgreSQL database (Supabase) via DATABASE_URL in environment variables.

STRICT PROCESS RULES (MUST FOLLOW IN EVERY STEP):
1. Prompt Logging Rule: Maintain a `prompts/` folder at the repository root. Save the exact verbatim user prompt and your full response into `prompts/session-01-backend.md` (append chronologically, never summarize or edit).
2. TDD Workflow: Follow strict Red-Green-Refactor. Write failing tests first, commit them (`test: ...`), write minimal production code to pass, commit (`feat: ...`), then refactor (`refactor: ...`).
3. AI Co-Authorship: Every single git commit MUST end with two blank lines followed by:
Co-authored-by: Antigravity AI <antigravity@users.noreply.github.com>
4. Clean Code: Follow SOLID principles, layered architecture (`routes` -> `controllers` -> `middlewares` -> `services` -> `repositories`/Prisma), custom error classes, and clear naming.

TASK 1 — GITHUB REPO, CLOUD SUPABASE SETUP & PRISMA SCHEMA:
1. Create project root structure with `backend/`, `frontend/`, `prompts/`, and `.gitignore` (ignoring `node_modules`, `.env`, `dist`, `coverage`).
2. Initialize a fresh Git repository at root (make sure the first commit is dated after receiving the assessment) and provide clear instructions/commands so I can link and push to a new public GitHub repository.
3. Inside `backend/`, initialize a Node.js + TypeScript + Express project with:
   - `express`, `cors`, `dotenv`, `bcryptjs`, `jsonwebtoken`, `zod`, `@prisma/client`
   - Dev dependencies: `vitest`, `supertest`, `@types/supertest`, `@types/express`, `@types/bcryptjs`, `@types/jsonwebtoken`, `prisma`, `typescript`, `tsx`
4. Create `backend/.env.example` with `DATABASE_URL` (Supabase PostgreSQL connection string with `?pgbouncer=true` or standard pooled/direct URI as needed) and `JWT_SECRET`. Also create `backend/.env` (gitignored) ready for my Supabase `DATABASE_URL` and `JWT_SECRET`.
5. Configure `backend/vitest.config.ts` and `package.json` scripts (`"build": "tsc"`, `"dev": "tsx watch src/server.ts"`, `"test": "vitest run"`).
6. Create `backend/prisma/schema.prisma` for PostgreSQL with:
   - `User`: `id` (String @id @default(uuid())), `name` (String), `email` (String @unique), `passwordHash` (String), `role` (Role enum `USER` | `ADMIN`, default `USER`), `createdAt` (DateTime @default(now()))
   - `Event`: `id` (String @id @default(uuid())), `eventCode` (String @unique), `name` (String), `venue` (String), `category` (String), `dateTime` (DateTime), `ticketPrice` (Float), `seatsAvailable` (Int), `createdAt` (DateTime @default(now())), `updatedAt` (DateTime @updatedAt)
   - `Booking`: `id` (String @id @default(uuid())), `userId` (String), `eventId` (String), `tickets` (Int), `totalPrice` (Float), `bookedAt` (DateTime @default(now())), `status` (BookingStatus enum `CONFIRMED` | `CANCELLED`, default `CONFIRMED`), relations to `User` and `Event`.
7. Run `npx prisma generate` and explain the exact `npx prisma db push` / `npx prisma migrate dev` command to run once `DATABASE_URL` is in `.env`.
8. Make clean git commits with the required `Co-authored-by` trailer and append this prompt + your response to `prompts/session-01-backend.md`.
```

### Assistant Response

Task 1 is complete. The repository, backend foundation, cloud Supabase Prisma setup, and TDD baseline are initialized and verified.

### What Was Created & Configured

1. **Root Structure & Git Repository**
   - Initialized a fresh Git repository on branch `main` at `d:/EVTBS`.
   - Created [.gitignore](file:///d:/EVTBS/.gitignore) ignoring `node_modules/`, `.env`, `.env.*` (with `!.env.example`), `dist/`, `build/`, `coverage/`, logs, and OS files.
   - Created `frontend/` placeholder ([.gitkeep](file:///d:/EVTBS/frontend/.gitkeep)), `prompts/` ([session-01-backend.md](file:///d:/EVTBS/prompts/session-01-backend.md)), and `backend/`.

2. **Backend Project, Dependencies & Scripts**
   - Created [package.json](file:///d:/EVTBS/backend/package.json) with runtime dependencies (`@prisma/client`, `bcryptjs`, `cors`, `dotenv`, `express`, `jsonwebtoken`, `zod`) and dev dependencies (`vitest`, `supertest`, `@types/supertest`, `@types/express`, `@types/cors`, `@types/bcryptjs`, `@types/jsonwebtoken`, `prisma`, `typescript`, `tsx`). Note: `prisma` and `@prisma/client` are aligned on `^6.19.3` so standard `url = env("DATABASE_URL")` in `schema.prisma` and `new PrismaClient()` work without extra adapter packages.
   - Configured scripts: `"build": "tsc"`, `"dev": "tsx watch src/server.ts"`, `"test": "vitest run"`.
   - Configured [tsconfig.json](file:///d:/EVTBS/backend/tsconfig.json) and [vitest.config.ts](file:///d:/EVTBS/backend/vitest.config.ts).

3. **Environment Configuration & Prisma Schema**
   - Created [.env.example](file:///d:/EVTBS/backend/.env.example) documenting both Supabase pooled (`?pgbouncer=true`) and direct `DATABASE_URL` formats plus `JWT_SECRET` and `PORT`.
   - Created gitignored [.env](file:///d:/EVTBS/backend/.env) ready for your Supabase `DATABASE_URL` and `JWT_SECRET`.
   - Created [schema.prisma](file:///d:/EVTBS/backend/prisma/schema.prisma) for PostgreSQL with `Role` (`USER`, `ADMIN`), `BookingStatus` (`CONFIRMED`, `CANCELLED`), `User`, `Event`, and `Booking` models and relations.
   - Ran `npx prisma generate`, producing Prisma Client `v6.19.3` in `backend/node_modules/@prisma/client`.

4. **TDD Foundation (Red → Green)**
   - **Red (`test:`)**: Added [health.test.ts](file:///d:/EVTBS/backend/tests/health.test.ts) covering `GET /health`, 404 JSON error responses, and Prisma `Role`/`BookingStatus` enums; verified it failed prior to implementation.
   - **Green (`feat:`)**: Implemented [AppError.ts](file:///d:/EVTBS/backend/src/errors/AppError.ts), [errorHandler.ts](file:///d:/EVTBS/backend/src/middlewares/errorHandler.ts), [health.controller.ts](file:///d:/EVTBS/backend/src/controllers/health.controller.ts), [health.routes.ts](file:///d:/EVTBS/backend/src/routes/health.routes.ts), [app.ts](file:///d:/EVTBS/backend/src/app.ts), and [server.ts](file:///d:/EVTBS/backend/src/server.ts).

### Verification Results

- `npm test` (in `backend/`): **1 test file passed, 3 tests passed** (`GET /health returns 200 ok`, `returns 404 JSON error for unknown routes`, `exposes expected Prisma Role and BookingStatus enums`).
- `npm run build` (in `backend/`): `tsc` exited with code `0`.

### Git Commits Created

All commits include two blank lines followed by `Co-authored-by: Antigravity AI <antigravity@users.noreply.github.com>`:
- `3de3508` — `chore: initialize project structure, backend setup, and Prisma schema`
- `e38b11d` — `test: add failing foundation tests for health endpoint, error handling, and Prisma enums`
- `8ce8f76` — `feat: implement Express app foundation, custom errors, and health endpoint`
- Plus the `docs:` commit adding [session-01-backend.md](file:///d:/EVTBS/prompts/session-01-backend.md).

---

### Next Steps for You

#### 1. Link and Push to a New Public GitHub Repository

1. Create a new **public** repository on GitHub (without initializing a README, `.gitignore`, or license).
2. From `d:\EVTBS`, run:

```powershell
git remote add origin https://github.com/<your-username>/<your-repo-name>.git
git branch -M main
git push -u origin main
```

#### 2. Push the Prisma Schema to Supabase

1. Open [backend/.env](file:///d:/EVTBS/backend/.env) and set `DATABASE_URL` to your Supabase PostgreSQL **direct** connection string (port `5432`) and set a strong `JWT_SECRET`.
   - If you use Supabase's transaction pooler (`6543` with `?pgbouncer=true`) at runtime, use the direct `5432` URL (or a separate `DIRECT_URL` if needed later) when running schema migrations.
2. From `d:\EVTBS\backend`, push the schema or create your initial migration:

```powershell
# Quick schema sync (no migration history files created):
npx prisma db push

# OR recommended for versioned migrations:
npx prisma migrate dev --name init
```
