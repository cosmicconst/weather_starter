# AI Agent Instructions

## Purpose

Provide a fast orientation for AI coding agents working on this weather starter app.

## Project overview

- Monorepo with two workspace packages: `frontend/` and `backend/`.
- The app is a minimal Singapore weather tracker with a React/Vite frontend and an Express backend.
- Backend stores locations and weather snapshots in SQLite via Drizzle ORM.
- Dev mode runs one Node process with Portless proxy and Vite middleware, so the frontend uses relative `/api` calls.

## Important files

- `README.md` — primary project documentation and commands.
- `package.json` — root scripts, workspace definitions, and shared dependencies.
- `backend/src/server.ts` — backend entry point and request routing.
- `backend/src/routes/locations.ts` — main API endpoints for locations.
- `backend/src/db.ts` — SQLite/Drizzle database setup and migration configuration.
- `backend/src/schema.ts` — Drizzle table definitions.
- `backend/src/weather.ts` — Singapore weather API client used by backend refresh logic.
- `backend/drizzle/` — generated Drizzle migration files.
- `frontend/src/api.ts` — frontend API client for `/api` endpoints.
- `frontend/src/App.tsx` and `frontend/src/components/` — UI and data presentation.
- `scripts/` — development helpers for dev, start, doctor, reset workflows.

## Key commands

Use the root workspace commands in most cases. This is a Yarn/NPM workspace repo with `frontend/` and `backend/`, so prefer the root wrapper scripts unless a task explicitly requires package-scoped work.

- `npm install` — install root workspace dependencies.
- `npm run dev` — start the app with Portless and Vite middleware.
- `npm run build` — build frontend and compile backend TypeScript.
- `npm run start` — run compiled production backend.
- `npm run doctor` — run health checks against `/health` and `/api/locations`.
- `npm run reset` — remove the local SQLite database.
- `npm run db:generate` — generate Drizzle migrations after schema changes.
- `npm run db:migrate` — apply Drizzle migrations to `backend/weather.db`.
- `npm test` — run tests via Vitest.
- `npm run test:watch` — run tests in watch mode.

## Backend conventions

- Backend is TypeScript ESM with `type: module`.
- Express routes are defined in `backend/src/routes/`.
- The backend picks up `DATABASE_PATH` from env, defaulting to `./backend/weather.db`.
- `backend/src/db.ts` applies Drizzle migrations on startup.
- Do not manually edit generated SQL files unless migrating schema intentionally.

## Frontend conventions

- Frontend is React 18 with Vite and Tailwind CSS.
- The app relies on relative API URLs under `/api` and uses the backend dev server.
- `frontend/package.json` defines `dev`, `build`, and `preview` commands for the frontend package only.
- Frontend code is under `frontend/src/`; new UI changes should follow existing component style.

## Testing and validation

- Focus automated test changes on `backend/src/routes/locations.test.ts` for API behavior.
- Use `npm run doctor` to verify the app is healthy after backend changes.
- Keep the existing `/health` and `/api/locations` contracts stable unless intentionally evolving the API.

## Notes for AI agents

- Prefer updating `README.md` when adding or changing user-facing commands or app flows.
- The app uses Singapore weather data from `https://api-open.data.gov.sg`.
- The dev environment depends on Portless for `.localhost` URLs; the printed URL after `npm run dev` is the canonical dev URL.
- `frontend` and `backend` are tightly coupled in dev mode, so backend route or API path changes often require frontend updates too.
- This workspace was previously managed with Copilot and may contain user/Copilot work in progress. Always inspect `git status --short` and relevant diffs before editing, and preserve unrelated changes.

## Codex continuation notes

- Use `CODEX_HANDOFF.md` for the latest repo-local continuation state when present.
- Current in-progress areas include map UI, theme selection, weather API shape fixes, and Windows validation fixes.
- Validate with `npm test` and `npm run build` after changes. If `npm run dev` is needed, use the Portless URL printed by the command.
- Keep Windows compatibility in mind for root npm scripts; avoid POSIX-only inline environment assignments in `package.json`.

## When to create or update this file

- Create a new top-level AI guidance file if none exists.
- Keep this file short and high-level; link to `README.md` for full setup and feature details.
