# Campus Placement Workflow Platform

A full-stack placement management platform that manages student profiles,
company drives, eligibility criteria, applications, and interview stages
through a single workflow, replacing manual spreadsheet-based coordination
between a placement cell and students.

Tech Stack: React, TypeScript, Node.js, Express, PostgreSQL

## Features
- Relational schema for students, companies, job requirements, applications, and selection rounds
- Eligibility engine that filters students against a job's minimum CGPA,
  maximum backlog count, and eligible branch list, with human-readable
  reasons returned for any student who doesn't qualify
- Application status workflow enforced as a state machine (applied ->
  shortlisted -> interview -> offer -> selected, or rejected/withdrawn from
  any stage) so the API rejects invalid stage skips or backward moves
- Role-based access control (student vs admin) via JWT, so only the
  placement cell can post drives, run eligibility reports, or advance an
  application's status
- Placement-cell-facing eligibility report per job posting, showing exactly
  which students qualify and why others don't, without manual cross-checking

## How It Works
1. `services/eligibilityEngine.ts` is the core business logic, kept separate
   from the Express routes so it can be unit tested independently: it
   compares a student record against a job's requirements and returns both
   an eligible/not-eligible verdict and the specific reasons
2. The same engine backs two different endpoints: `/jobs/eligible/:studentId`
   (student-facing, only shows drives they qualify for) and
   `/jobs/:jobId/eligibility-report` (admin-facing, shows the full class with
   pass/fail reasons)
3. `canTransition()` implements the application status state machine,
   checked before any status update is persisted, so the workflow can't be
   corrupted by an out-of-order API call
4. All registration and eligibility inputs are validated with Zod schemas
   before touching the database

## Getting Started

### Database
Create a PostgreSQL database and set `DATABASE_URL` in a `.env` file (see `.env.example`).

### Backend
```
cd backend
npm install
npm run migrate    # creates all tables
npm run dev
```
Server runs on http://localhost:4000

### Frontend
```
cd frontend
npm install
npm run dev
```
App runs on http://localhost:5173

## API
| Method | Endpoint                              | Description                                      |
|--------|-----------------------------------------|------------------------------------------------------|
| POST   | /api/auth/register                     | Register a student or admin account                    |
| POST   | /api/auth/login                        | Login, returns a JWT                                     |
| POST   | /api/jobs (admin)                      | Post a new job requirement / drive                         |
| GET    | /api/jobs/eligible/:studentId          | Drives a specific student is eligible for                   |
| GET    | /api/jobs/:jobId/eligibility-report (admin) | Full eligibility breakdown for a job posting            |
| POST   | /api/applications (student)            | Apply to a drive (rejected if not eligible)                   |
| PATCH  | /api/applications/:id/status (admin)   | Advance an application's status, enforced by the state machine |

## Roadmap
- Interview scheduling and calendar integration for selection rounds
- Bulk resume upload and parsing for faster student onboarding
- Analytics dashboard: placement rate by branch, CTC trends by year

---
Built by Anusha V
