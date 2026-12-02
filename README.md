# Campus Placement Workflow Platform — Eligibility Engine and Application Workflow

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white) ![React](https://img.shields.io/badge/React-61DAFB?logo=react&logoColor=white) ![Node.js](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white) ![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)

A full-stack platform that manages student profiles, company drives, eligibility criteria, applications and interview stages in one workflow, replacing spreadsheet coordination between a placement cell and students.

> **Stack:** React · TypeScript · Node.js · Express · PostgreSQL · JWT · bcrypt · Zod · Vite

---

## Contents

- [Why I built this](#why-i-built-this)
- [Screenshots](#screenshots)
- [Features](#features)
- [How it works](#how-it-works)
- [Quick start](#quick-start)
- [API](#api)
- [Scripts](#scripts)
- [Project structure](#project-structure)
- [Architecture](#architecture)
- [Testing](#testing)
- [Security](#security)
- [Deployment](#deployment)
- [Configuration](#configuration)
- [Extending the project](#extending-the-project)
- [Future improvements](#future-improvements)
- [Further documentation](#further-documentation)

---

## Why I built this

The problem this project addresses, and the approach it takes:

- **Rules as code:** an eligibility engine returns a verdict *and* the reasons.
- **Safe workflow:** application status is a state machine, so invalid stage skips are rejected by the API.
- **Roles:** students and admins (the placement cell) see and do different things.

## Screenshots

No screenshots have been added yet. Run the app (see [Quick start](#quick-start)).

## Features

| Area | What it does |
| --- | --- |
| **Schema** | Relational tables for students, companies, job requirements, applications and selection rounds |
| **Eligibility** | Filters students on minimum CGPA, maximum backlogs and eligible branches, with human-readable reasons for anyone who does not qualify |
| **State machine** | applied → shortlisted → interview → offer → selected, or rejected or withdrawn from any stage; out-of-order moves are rejected |
| **Roles** | Student and admin roles via JWT; only the placement cell can post drives, run reports or advance applications |
| **Admin report** | Per-job eligibility report showing who qualifies and why others do not |

## How it works

One eligibility engine backs both the student view and the admin report, and a state machine guards every status change.

```mermaid
stateDiagram-v2
    [*] --> applied
    applied --> shortlisted
    shortlisted --> interview
    interview --> offer
    offer --> selected
    applied --> rejected
    shortlisted --> rejected
    interview --> rejected
    offer --> rejected
    applied --> withdrawn
    shortlisted --> withdrawn
    interview --> withdrawn
    offer --> withdrawn
    selected --> [*]
```

1. `services/eligibilityEngine.ts` compares a student record with a job's requirements and returns an eligible or not-eligible verdict plus the specific reasons.
2. The same engine backs `/jobs/eligible/:studentId` (student-facing) and `/jobs/:jobId/eligibility-report` (admin-facing).
3. `canTransition()` implements the application state machine and is checked before any status update is saved.
4. Registration and eligibility inputs are validated with Zod schemas before touching the database.

## Quick start

Requires **Node.js** and **PostgreSQL**.

### Database

Create a PostgreSQL database and set the variables in `backend/.env` (copy `backend/.env.example`).

### Backend

```bash
cd backend
npm install
npm run migrate     # creates all tables
npm run dev
```

Server runs on `http://localhost:4000`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

App runs on `http://localhost:5173`.

## API

Base URL `http://localhost:4000`.

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/api/auth/register` | Register a student or admin account |
| POST | `/api/auth/login` | Log in; returns a JWT |
| POST | `/api/jobs` (admin) | Post a new job requirement or drive |
| GET | `/api/jobs/eligible/:studentId` | Drives a student is eligible for |
| GET | `/api/jobs/:jobId/eligibility-report` (admin) | Full eligibility breakdown for a job |
| POST | `/api/applications` (student) | Apply to a drive (rejected if not eligible) |
| PATCH | `/api/applications/:id/status` (admin) | Advance an application, enforced by the state machine |

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` (in `backend/`) | Start the API with `ts-node-dev` and auto-restart |
| `npm run build` (in `backend/`) | Compile TypeScript to `dist/` |
| `npm start` (in `backend/`) | Run the compiled server |
| `npm run migrate` (in `backend/`) | Create the database tables |
| `npm run dev` (in `frontend/`) | Vite dev server on port 5173 |
| `npm run build` (in `frontend/`) | Type-check and build the frontend |
| `npm run preview` (in `frontend/`) | Serve the production build locally |

## Project structure

```
campus-placement-platform/
├── backend/
│   ├── src/
│   │   ├── db/
│   │   │   ├── migrate.ts        # Creates all tables
│   │   │   └── pool.ts
│   │   ├── middleware/
│   │   │   └── auth.ts           # JWT verification and role checks
│   │   ├── routes/
│   │   │   ├── applications.ts   # Applications and status changes
│   │   │   ├── auth.ts           # Register and login
│   │   │   └── jobs.ts           # Drives and eligibility
│   │   ├── services/
│   │   │   └── eligibilityEngine.ts # Eligibility rules and reasons
│   │   └── server.ts             # Express app
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
└── frontend/
    ├── src/
    │   ├── App.tsx               # Student and admin UI
    │   ├── api.ts
    │   ├── index.css
    │   └── main.tsx
    ├── index.html
    ├── package.json
    ├── tsconfig.json
    └── vite.config.ts
```

## Architecture

- The eligibility rules are in `services/eligibilityEngine.ts` and the transition rules in `canTransition()`; neither imports Express, so both can be unit tested.
- `middleware/auth.ts` verifies the JWT and enforces the student and admin roles.
- Routes validate input with Zod before calling the services and the database.

More detail in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Testing

There are **no automated tests yet**. `eligibilityEngine.ts` and `canTransition()` is a separate module with no Express imports, which is what makes it easy to unit test; adding that suite (for example with Vitest or Jest) is the first item under [Future improvements](#future-improvements).

## Security

What the code does:

- Passwords are hashed with **bcrypt**.
- Sessions use **JWT**; the signing key comes from `JWT_SECRET` in the environment. The example value (`change-this-in-production`) must be replaced.
- Role checks (student vs admin) are enforced in middleware.
- Registration and eligibility inputs are validated with **Zod**.
- SQL uses **parameterised queries** (`$1`, `$2`, ...) through `pg`, not string concatenation.
- CORS is enabled for all origins (`app.use(cors())`).
- There is no rate limiting, token refresh or HTTPS handling in the app itself.

## Deployment

Not deployed anywhere. It runs locally against a PostgreSQL database you create (see [Quick start](#quick-start)). The backend has `build` (`tsc`) and `start` scripts for a production run, and the frontend builds with `npm run build`. For a real deployment I would run PostgreSQL as a managed service, set the environment variables in the host, serve the API behind HTTPS and restrict CORS to the frontend origin.

## Configuration

| Variable | Where | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | `backend/.env` | PostgreSQL connection string |
| `JWT_SECRET` | `backend/.env` | Key used to sign JWTs; change the example value |
| `PORT` | `backend/.env` | API port (the example uses 4000) |

## Extending the project

- **New eligibility rule:** add a check and a reason in `services/eligibilityEngine.ts`.
- **New workflow stage:** extend the transition table used by `canTransition()`.
- **New role:** add it to the middleware and the routes that need it.

## Future improvements

What I'd build next, roughly in priority order:

1. Unit tests for the eligibility engine and the state machine.
2. Interview scheduling and calendar integration.
3. Bulk resume upload and parsing.
4. Analytics: placement rate by branch and CTC trends by year.

## Further documentation

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md): modules, data flow and the reasoning behind the main pieces
- [`CONTRIBUTING.md`](CONTRIBUTING.md): workflow, conventions and the pull request checklist
- [`CHANGELOG.md`](CHANGELOG.md)

---

Built by Anusha V · https://www.linkedin.com/in/anushav20
