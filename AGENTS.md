<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Reserva Aí — frontend

Next.js 16 App Router + React 19 + Tailwind v4 + shadcn/ui. Backend is an external
Spring-style API (problem+json errors). UI and domain code are in Brazilian Portuguese.

## Commands

- `npm run dev` / `npm run build` / `npm run start`
- `npm run lint` — ESLint flat config (`eslint` with no args, lints the repo).
- `npx tsc --noEmit` — there is no `typecheck` script. `next build` also type-checks.
- `npm test` — Jest suite once; `npm run test:watch` to watch.
- Use **npm** (`package-lock.json` is the lockfile). `pnpm` appears in `dependencies` but is not the package manager.

## Tests

- Jest 30 + `ts-jest` (`jest.config.ts`). Default `testEnvironment` is `jsdom`; route-handler
  suites opt into Node with a `/** @jest-environment node */` docblock at the top of the file.
- Suites live in `__tests__/<dominio>/` and mirror `src/`: domain helpers
  (`reservas/contrato.test.ts`), BFF route handlers (`dispositivos/routes.test.ts`) and component
  tests (`.tsx`, Testing Library). Only `**/__tests__/**/*.test.(ts|tsx)` is collected, so
  anything else placed next to a suite is ignored.
- `@/` maps to `src/`, and `\.(css|scss|sass)$` maps to `__mocks__/fileMock.ts` via
  `moduleNameMapper`. `jest.setup.ts` only imports `@testing-library/jest-dom`.
- Route-handler tests `jest.mock` `next/headers` (`cookies`), `@/lib/api` (`apiFetch`) and
  sometimes `next/server` (a minimal `NextResponse` stub). Those calls are hoisted, so they must
  stay above the imports of the code under test.
- Component tests stub `@/components/ui/dialog` with plain `<div role="dialog">` wrappers instead
  of exercising Radix portals, mock `sonner`'s `toast`, and assign `global.fetch` a `jest.fn()`
  returning a hand-rolled `Response`-like object (`jsdom` has no `Response`).
- `describe`/`it` names and the coverage notes at the top of each file are in pt-BR.
- The full suite passes (`npm test`, 49 suites / 671 tests) — keep it that way.

## Environment

- `.env.local` needs `API_URL` (server-only, e.g. `http://localhost:8080/api/v1`). This is the
  only variable the app actually relies on; `.env.local` is gitignored and there is no `.env.example`.
- `NEXT_PUBLIC_API_URL` is only read by the unused legacy browser client `src/lib/api/client.ts`
  (and dead code in `ModalRemoverUsuario.tsx`). Don't add new direct-to-backend browser calls.

## Architecture

- `src/app/(public)/login` and `src/app/(app)/*` are route groups; `(app)/layout.tsx` renders the
  authenticated `Header` and reads the `role` cookie. `/api/**` is excluded from the proxy matcher.
- `src/proxy.ts` is Next 16's renamed middleware (not `middleware.ts`). It redirects unauthenticated
  users to `/login` and forces `ADMIN` users to `/usuarios`.
- **BFF pattern:** client components call local `/api/*` route handlers, which call the backend via
  `apiFetch` (`src/lib/api.ts`). It attaches `Authorization: Bearer <token>` from the `token` cookie,
  sets `cache: "no-store"`, and forwards status + `Content-Type`. New backend calls should follow this,
  not hit the API from the browser.
- Frontend route names differ from backend paths: `/api/salas` → `/rooms`, `/api/dispositivos` →
  `/devices`, `/api/usuarios` → `/usuarios`, `/api/reservas/**` → `/reserves/**`.
- `@/lib/api` resolves to `src/lib/api.ts` (`apiFetch`), **not** `src/lib/api/index.ts`. Import
  `apiClient`/types/device helpers from explicit paths (`@/lib/api/types`, `@/lib/api/device`).
- Auth is cookie-based: the login route copies backend `Set-Cookie` headers, and `token` + `role`
  cookies are read with `await cookies()` in layouts, pages, and route handlers.
- Roles: `ADMIN`, `WEG`, `MANAGEMENT`, `SENAI`. Permission helpers live in `src/lib/auth/`
  (`podeGerenciarCatalogo`, `podeGerenciarTablets`, `getAllowedDeviceTypes`). Enforce permissions
  server-side in the route handler; client-side checks are only cosmetic.
- Errors: parse with `lerProblema` / `mensagemDe` (`src/lib/problem.ts`; duplicated in
  `src/features/reservas/utils.ts`). Backend field errors are mapped to form fields in
  `errosDoProblema` (`features/reservas/novaReserva.ts`).
- Next 16 request APIs are async: `await cookies()`, `await params` in route handlers.

## Conventions

- Keep domain naming in pt-BR (`novaReserva.ts`, `podeCancelar`, `mensagemDe`, UI strings). Mixed
  English is used for API field names and types only.
- Features live in `src/features/<dominio>/` (`types.ts`, `utils.ts`, components, API wrapper).
  Shared primitives are in `src/components/ui`; app shell in `src/components/layout`.
- shadcn config uses style `radix-vega`, Tailwind v4 CSS-first (`postcss.config.mjs` +
  `@tailwindcss/postcss`; there is no `tailwind.config.*`). Generated `src/components/ui/*` import
  `cn` from the `cn` package and Radix from `radix-ui`; hand-written code imports `cn` from
  `@/lib/utils`. Follow the surrounding file rather than regenerating blindly.
- `src/app/globals.css` currently only contains `@import "tailwindcss";` — shadcn theme tokens
  (`--primary`, `--border`, `--radius-md`, …) are not defined, so those utilities render unstyled.
- Booking rules hard-code `America/Sao_Paulo`, business hours `07:30–21:45`, and no weekends
  (`src/features/reservas/contrato.ts`). Never rely on the machine's local timezone.
- Windows dev machine: avoid files in the same folder whose names differ only by case
  (`MinhasReservas.tsx` vs `minhasReservas.ts` currently makes `tsc` fail with TS1149).

## Git

- `develop` is the active integration branch; `main` is release. Work on `feature/<issue>-<slug>`
  branches (matches existing history and PRs).
- `CLAUDE.md` is just `@AGENTS.md`; keep this file as the single source of instructions.
