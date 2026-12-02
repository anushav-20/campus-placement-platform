# Architecture

This document explains how Campus Placement Workflow Platform is put together. The [README](../README.md) gives the overview.

## 1. Goals

- Make eligibility decisions consistent and explainable.
- Make illegal workflow moves impossible through the API.

## 2. Modules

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

## 3. Flow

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

## 4. Design notes

- Returning reasons, not just a boolean, lets the admin report explain every exclusion.
- A transition table is easier to audit than scattered `if` checks.

## 5. Known limitations

- No tests or seed data in the repository.
- No rate limiting.
- Resume upload is not implemented.
