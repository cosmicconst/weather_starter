# Codex Handoff

This repository was previously managed with Copilot. Preserve existing work in progress and inspect diffs before changing files.

## Current state

- App: Singapore weather tracker with React/Vite frontend and Express/SQLite/Drizzle backend.
- Main guidance: `AGENTS.md`; full setup and feature roadmap: `README.md`.
- Current WIP includes a map card, theme selector, expanded theme CSS, weather API response-shape fixes, and root TypeScript config work.
- `frontend` and `backend` are coupled in dev mode through one Express/Vite process, so API changes often require matching frontend updates.

## Known continuation priorities

1. Keep validation Windows-compatible. Root test scripts should not use POSIX inline environment assignment.
2. Keep the map implementation compatible with the installed `react-leaflet` types.
3. Validate backend weather API parsing after changing `backend/src/weather.ts`, especially for mixed v1/v2 Singapore data.gov.sg response shapes.
4. Treat generated Drizzle SQL as generated output; change schema first, then run migration generation intentionally.

## Validation

Run these from the repo root:

```bash
npm test
npm run build
```

For runtime validation:

```bash
npm run dev
npm run doctor
```

Use the Portless URL printed by `npm run dev` as the canonical local URL.

## Git hygiene

- Do not reset or discard uncommitted files unless explicitly requested.
- Before implementation, run `git status --short` and inspect any touched-file diffs.
- If unrelated user changes exist, leave them intact and scope edits to the requested task.

## Session saved 2026-05-26

- User asked to retain the repo guidance and save the session.
- Active IDE context at save time: `.vscode/mcp.json`; also open: `CODEX_HANDOFF.md`.
- Important repo guidance is captured in `AGENTS.md`, including project overview, important files, root npm commands, backend/frontend conventions, validation expectations, and continuation notes.
- Current uncommitted state includes modified backend weather/db/routes tests, frontend API/UI/theme files, root config/scripts, and untracked `AGENTS.md`, `CODEX_HANDOFF.md`, map/theme components, and root `tsconfig.json`.
- Continue to preserve all existing user/Copilot work in progress. Inspect diffs before editing files touched by the current WIP.
