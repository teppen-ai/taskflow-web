# TaskFlow — Product Requirements Document

## Original Problem Statement

Build a web application where users can create and join projects, assign tasks, and track progress. Each user has a role (Admin or Member), and tasks should be manageable within teams. A simplified version of Trello / Asana.

## Architecture / Tasks Done

- **Frontend:** React 19 + **Vite 8** + **Tailwind CSS v4** + shadcn/ui + lucide + sonner + axios + react-router 7. Build uses Vite (CRA / craco removed). Tailwind v4 via `@tailwindcss/vite` plugin with `@theme` tokens in CSS.
- **Backend:** FastAPI + Motor (async MongoDB) + PyJWT + bcrypt. UUID string IDs (no ObjectId leakage). All routes under `/api`.
- **Auth:** JWT (24h access token) via httpOnly cookie + `Authorization: Bearer` header fallback.
- **DB collections:** `users`, `projects`, `tasks`. Unique index on `users.email`.

## User Personas

1. **Project Admin** — creates projects, manages members, creates/edits/deletes tasks, assigns work, sees full dashboard.
2. **Project Member** — views projects they belong to, updates status on tasks assigned to them.

## Core Requirements (Static)

- Email/password signup + login (JWT)
- Create projects (creator = admin); add/remove members by email
- Tasks: title, description, due date, priority (low/med/high), assignee, status (todo/in_progress/done)
- Dashboard: total tasks, by status, per user, overdue, total projects, my tasks
- Role-based access enforced server-side
- Filters/search on tasks (priority, assignee, free-text)

## What's Been Implemented

### 2026-05-16 — MVP Complete
- Backend: full auth + projects + members + tasks + dashboard endpoints (`/app/backend/server.py`)
- Frontend: Login, Signup, Dashboard, Projects list, Project detail with Kanban (HTML5 drag-drop) + List view, Task dialog (create/edit/delete), Member dialog, filters bar
- Seed admin (`admin@taskflow.com` / `admin123`) on startup
- Testing agent verified: 20/21 backend tests pass; all critical frontend flows verified
- README.md authored at `/app/README.md` for local-machine setup

### 2026-05-16 — Build System Migration
- Migrated from CRA + craco + Tailwind v3 → **Vite 8 + Tailwind v4 + React 19**
- `vite.config.js` with `@` alias, `envPrefix: ["REACT_APP_", "VITE_"]` (preserves existing `REACT_APP_BACKEND_URL`)
- All source files renamed `.js` → `.jsx`
- Tailwind config converted from `tailwind.config.js` → CSS `@theme` directive
- PostCSS / CRACO / `tailwindcss-animate` removed
- Verified: `yarn build` succeeds (107KB JS gzipped), `yarn start` (Vite dev) serves on port 3000

## Prioritised Backlog

### P1 (next)
- Brute-force lockout on `/api/auth/login` (5 fails → 15min lock)
- Migrate `@app.on_event` to FastAPI lifespan handlers
- Replace `CORS_ORIGINS="*"` with explicit allow-list

### P2 (nice to have)
- Forgot-password / password reset flow
- Task comments + activity log
- File attachments on tasks (object storage)
- Notifications / @mentions
- Email invites for new project members
- Bulk task operations
- Multi-select drag on Kanban
- Saved filter presets

## Test Credentials

See `/app/memory/test_credentials.md` — admin@taskflow.com / admin123 (seeded).
