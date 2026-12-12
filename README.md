# StagePass — Event Ticket Booking System (TDD Kata)

[![StagePass CI](https://github.com/Flamekaiser17/ticket-booking-TDD/actions/workflows/ci.yml/badge.svg)](https://github.com/Flamekaiser17/ticket-booking-TDD/actions/workflows/ci.yml)

A full-stack Event Ticket Booking System built using **Test-Driven Development (Red–Green–Refactor)**, **SOLID principles**, and **ACID database transactions** on PostgreSQL.

---

## Live Deployment

| Service | URL | Platform |
| --- | --- | --- |
| **Frontend SPA** | https://ticketbookingtdd.vercel.app/ | Vercel |
| **Backend REST API** | https://ticket-booking-tdd.onrender.com | Render |
| **Health Check** | https://ticket-booking-tdd.onrender.com/health | Render |

> **Note:** Render's free tier may take ~30–50 seconds to wake up on the first cold request.

---

## Tech Stack

- **Backend:** Node.js, TypeScript, Express 5, Prisma ORM (`@prisma/client`), PostgreSQL (Supabase), Zod, `bcryptjs`, `jsonwebtoken`, `cors`
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, `lucide-react` ("StagePass — Editorial Box-Office" design system)
- **Testing:** Vitest, Supertest, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`
- **CI/CD & Hosting:** GitHub Actions (`.github/workflows/ci.yml`), Render (API), Vercel (SPA), Supabase (Managed PostgreSQL)

---

## Architecture & SOLID Design

The backend follows a strict layered architecture with Dependency Inversion so services depend on repository contracts rather than concrete Prisma calls:

```text
HTTP Request
  └─▶ routes/        (Express routing + authenticate / requireAdmin / validateBody / validateQuery)
        └─▶ controllers/ (Thin HTTP request/response adapters)
              └─▶ services/    (Business logic & domain orchestration via repository interfaces)
                    └─▶ repositories/ (IUserRepository, IEventRepository, IBookingRepository -> Prisma)
                          └─▶ PostgreSQL (Supabase / CI Postgres 16)
```

### Key Engineering & Domain Highlights

- **ACID Seat Locking & Race-Condition Safety:** `POST /api/events/:id/book` runs inside `prisma.$transaction` using an atomic conditional update (`where: { id, seatsAvailable: { gte: tickets }, dateTime: { gt: now } }`), preventing overselling or negative seat counts under concurrent requests.
- **Price Snapshots:** Each booking persists `totalPrice = Number((event.ticketPrice * tickets).toFixed(2))` at booking time so later ticket price edits never alter historical receipts.
- **Idempotent-Safe Cancellation:** `POST /api/bookings/:id/cancel` enforces ownership (`403` for other users), pre-show timing (`400` if started), and an atomic `status: CONFIRMED -> CANCELLED` conditional update before incrementing `seatsAvailable`—preventing double-cancellation seat inflation.
- **Role-Based Access Control (RBAC):** JWT authentication (`authenticate`) and role guards (`requireRole`, `requireAdmin`) protect user and admin endpoints, using separate `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` signing keys.
- **Centralized Error Handling:** Custom `AppError` hierarchy (`BadRequestError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`), Zod validation formatting, and Prisma `P2002` conflict translation in `errorHandler`.

---

## API Endpoints Reference

### Health & Auth

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Service health check (`{ status: "ok" }`) |
| `POST` | `/api/auth/register` | Public | Register a new `USER`, hash password, return JWTs |
| `POST` | `/api/auth/login` | Public | Authenticate credentials, return `{ userId, role }` JWTs |

### Events

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/events` | Authenticated | List all upcoming events (`dateTime > now`) |
| `GET` | `/api/events/search` | Authenticated | Filter upcoming events by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` |
| `POST` | `/api/events` | Admin | Create an event with unique `eventCode` |
| `PUT` | `/api/events/:id` | Admin | Update event details (enforces unique `eventCode`) |
| `DELETE` | `/api/events/:id` | Admin | Delete an event |

### Bookings

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/events/:id/book` | Authenticated | Atomically reserve `tickets >= 1` and snapshot `totalPrice` |
| `POST` | `/api/events/:id/add-seats` | Admin | Atomically add `seats >= 1` to `seatsAvailable` |
| `GET` | `/api/bookings/me` | Authenticated | Fetch logged-in user's bookings with event details |
| `POST` | `/api/bookings/:id/cancel` | Authenticated | Cancel owner's upcoming `CONFIRMED` booking and restore seats |

---

## Application Screenshots

### 1. Editorial Split-Screen Sign In & Registration
![StagePass Split-Screen Authentication](docs/screenshots/01-auth-split-screen.png)

### 2. Upcoming Events Dashboard & Multi-Criteria Search
![StagePass Upcoming Events Dashboard](docs/screenshots/02-upcoming-events.png)

### 3. My Bookings Digital Pass Wallet & Cancellation
![StagePass My Bookings](docs/screenshots/03-my-bookings.png)

### 4. Admin Studio (Create, Edit, Add Seats, Delete)
![StagePass Admin Studio](docs/screenshots/04-admin-studio.jpg)

---

## Local Setup & Running Instructions

### Prerequisites

- Node.js `20+` (developed on Node `24.x`, CI tested on Node `20`)
- npm `10+`
- A PostgreSQL database URL (e.g., Supabase PostgreSQL)

### 1. Clone the Repository

```bash
git clone https://github.com/Flamekaiser17/ticket-booking-TDD.git
cd ticket-booking-TDD
```

### 2. Backend Setup (`backend/`)

```bash
cd backend
npm install
cp .env.example .env
```

Configure `backend/.env`:

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string (Supabase Session Pooler or Direct URI) |
| `JWT_ACCESS_SECRET` | Yes | Secret used to sign/verify access JWTs |
| `JWT_REFRESH_SECRET` | Yes | Separate secret used to sign refresh JWTs |
| `JWT_ACCESS_EXPIRES_IN` | No | Access token TTL (default `15m`) |
| `JWT_REFRESH_EXPIRES_IN` | No | Refresh token TTL (default `7d`) |
| `FRONTEND_URL` | No | Allowed CORS origin(s), comma-separated (default `http://localhost:5173`) |
| `PORT` | No | Server port (default `4000`) |

Sync the Prisma schema and start the dev server:

```bash
npx prisma generate
npx prisma db push
npm run dev
```

The backend API will run at `http://localhost:4000`.

### 3. Frontend Setup (`frontend/`)

```bash
cd frontend
npm install
npm run dev
```

The Vite dev server runs at `http://localhost:5173` and proxies `/api` requests to `http://localhost:4000` automatically. For custom or deployed backends, copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_BASE_URL`.

---

## Test Suite Report

Both backend integration suites (run against real PostgreSQL with scoped cleanup) and frontend component/flow suites pass cleanly via Vitest and GitHub Actions CI:

### Backend (`cd backend && npm test`) — 33 Tests Passed (4 Suites)

| Suite | Tests | Coverage |
| --- | --- | --- |
| `tests/health.test.ts` | 3 | `/health` endpoint, 404 JSON handling, Prisma `Role` & `BookingStatus` enums |
| `tests/auth.test.ts` | 10 | Registration (`201`, `409`, `400`), bcrypt hashing, login (`200`, `401`), `authenticate` & `requireAdmin` RBAC (`401`, `403`, `200`) |
| `tests/events.test.ts` | 9 | Admin event CRUD, duplicate `eventCode` (`409`), upcoming-only filtering, multi-criteria search (`name`, `venue`, `category`, dates, price range) |
| `tests/bookings.test.ts` | 11 | Atomic booking, `totalPrice` snapshot, past-event/invalid-count guards, 5-way concurrent race-condition protection, `add-seats`, `GET /api/bookings/me`, cancellation + double-cancel prevention |

### Frontend (`cd frontend && npm test`) — 16 Tests Passed (5 Suites)

| Suite | Tests | Coverage |
| --- | --- | --- |
| `src/context/AuthContext.test.tsx` | 2 | `localStorage` persistence, automatic `Bearer` header attachment, backend error parsing |
| `src/components/auth/AuthScreen.test.tsx` | 2 | Client-side validation and backend auth error alerts |
| `src/components/events/EventsDashboard.test.tsx` | 3 | Upcoming events load, `Sold Out` / `Event Started` disabled CTAs, search & reset, admin navbar tab gating |
| `src/components/bookings/BookingFlow.test.tsx` | 4 | Live `₹` total calculation, booking submission & immediate seat sync, `MyBookingsView` status & cancellation flow |
| `src/components/admin/AdminStudio.test.tsx` | 5 | Event creation, `409` duplicate error display, `Add Seats`, modal editing, two-step deletion & `404` handling |

### Automated CI/CD Pipeline

Every push and pull request to `main` runs `.github/workflows/ci.yml`:
- **`frontend-ci`:** Runs `npm ci`, `npm test`, and `npm run build` (`tsc -b && vite build`) on Node 20.
- **`backend-ci`:** Spins up a `postgres:16-alpine` service container, runs `npx prisma generate`, `npx prisma db push`, `npm run build`, and `npm test`.

---

## My AI Usage

### AI Tools Used
- **Antigravity AI (powered by Gemini)** was used as an AI pair programmer throughout the backend, frontend, CI/CD, and documentation phases. All conversation sessions and verbatim prompts are preserved in the [`prompts/`](prompts/) folder.

### How AI Was Used
1. **TDD Scaffolding & Red–Green–Refactor Discipline:** Used AI to structure the Vitest + Supertest integration test suites (`auth.test.ts`, `events.test.ts`, `bookings.test.ts`) before writing production code, maintaining separate `test:`, `feat:`, and `refactor:` commits.
2. **Backend Architecture & Concurrency Design:** Collaborated with AI to design the layered `routes -> controllers -> middlewares -> services -> repositories` structure, custom `AppError` hierarchy, Zod validation schemas, and Prisma `$transaction` atomic `updateMany` guards (`seatsAvailable >= tickets` and `status = CONFIRMED`) to eliminate race conditions.
3. **Frontend Implementation ("StagePass"):** Used AI to build the React + TypeScript + Tailwind v4 SPA (`AuthScreen`, `EventsDashboard`, `BookingModal`, `MyBookingsView`, `AdminStudioView`) along with Vitest + React Testing Library test coverage.
4. **CI/CD & Troubleshooting:** Used AI to configure the GitHub Actions PostgreSQL service workflow, Render/Vercel CORS and build settings, and diagnose real-world environment issues (such as Supabase IPv4 Session Pooler vs. IPv6 Direct URI, `@` password URL-encoding, Express 5 read-only `req.query`, and Prisma/TypeScript v7 compatibility).

### Developer Verification & Reflection
- Every generated module, database transaction, error status code, and UI flow was manually reviewed, executed against live Supabase PostgreSQL, tested in the browser across desktop/mobile flows on the live Vercel + Render deployment, and verified through `vitest` and TypeScript builds.
- AI significantly accelerated boilerplate setup, test case enumeration, and UI iteration while freeing focus for domain invariants, concurrency safety, cloud database networking, and end-to-end verification.
