# Padivu

Local browser session recording monorepo: Chrome Extension (MV3) + Next.js web app. Recordings stay on-device in IndexedDB — no backend, no auth.

## Monorepo layout

- `apps/web` — Next.js 15 App Router (`@padivu/web`)
- `apps/extension` — Chrome Extension Manifest V3 (`@padivu/extension`)
- `packages/shared` — shared types, constants, utils (`@padivu/shared`)

## Commands

| Command | Purpose |
| --- | --- |
| `pnpm install` | Install workspace deps |
| `pnpm build --filter=@padivu/shared` | Build shared package (required before web/extension work) |
| `pnpm dev:web` | Next.js on http://localhost:3000 |
| `pnpm dev:extension` | Extension Vite watch → `apps/extension/dist` |
| `pnpm lint` | Lint all packages |
| `pnpm typecheck` | Type-check all packages |
| `pnpm test` | Run unit tests |
| `pnpm format:check` | Prettier check |

Package manager is **pnpm@10.11.0** (see root `package.json`). Node **≥ 20**.

## Conventions

- TypeScript everywhere; named exports for components, hooks, and utils
- Prefer interfaces over types for object shapes; avoid `any` and enums
- Keep component/hook/util files under ~150 lines
- Follow existing patterns in each package; do not expand scope beyond the task
- Prefer verifying with `pnpm lint`, `pnpm typecheck`, and relevant `pnpm test` filters before finishing

## Cursor Cloud specific instructions

- Dependencies are installed via `.cursor/environment.json` (`corepack` + `pnpm install`)
- A `web` terminal starts shared build + `pnpm dev:web` on port 3000
- For web UI work: confirm http://localhost:3000 responds after the web terminal is up
- For extension work: run `pnpm build --filter=@padivu/extension` or `pnpm dev:extension`; load unpacked from `apps/extension/dist` only when a browser with extension support is available
- Extension ↔ web transfer needs a Padivu tab at the configured web URL (default localhost:3000); otherwise the extension falls back to downloading `.webm`
- No secrets required for local/dev verification (no backend/auth)
- Prefer package-scoped checks when possible, e.g. `pnpm test --filter=@padivu/web`
- Do not commit `.env` files or credentials; use Cursor dashboard Secrets if secrets are added later
