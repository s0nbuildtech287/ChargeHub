# AGENTS.md — ChargeHub Project

## Mandatory Pre-Work Rule (Skills First)
- **ALWAYS read the relevant `SKILL.md` files in `SKILLS/` before designing, refactoring, reviewing, or building UI/architecture.** Do not rely on memory or assumptions when a matching skill exists:
  - Architecture & repo structure: `SKILLS/project-architecture/SKILL.md`, `SKILLS/agent-skills/skills/codebase-architecture/SKILL.md`
  - Code review, refactoring & cleanup: `SKILLS/agent-skills/skills/tidy/SKILL.md`, `SKILLS/superpowers/`
  - UI/UX & frontend quality: `SKILLS/frontend-design/SKILL.md`, `SKILLS/better-design/`, `SKILLS/ui-audit/`
  - Planning & multi-step execution: `SKILLS/planning-with-files/`

## Structure & Boundaries
- **Backend (`backend/src/main/java/com/chargehub`):**
  - `web/` controllers stay thin and delegate to `service/`.
  - `sync/` isolates external ingestion (Overpass/OSM, Dilab API, RSS agent) from core business `service/`.
  - `config/HostAuthInterceptor` protects `/api/host/**` via `X-Host-Token`.
  - Never hardcode `DILAB_API_KEY` or `HOST_ACCESS_CODE` in source files; pass via environment variables.
- **Frontend (`frontend/src`):**
  - Keep `app/*/page.tsx` focused on layout/coordination; extract large modals or panels into `components/<feature>/`.
  - Wrap `useSearchParams()` / `useParams()` routes in `<Suspense>` for Next.js 16 Cache Components compatibility.

## Verification Commands
- Backend tests: `cd backend && mvn test`
- Frontend lint & build: `cd frontend && npm run lint && npm run build`
