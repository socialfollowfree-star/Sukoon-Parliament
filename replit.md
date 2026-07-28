# Sukoon Edu Village Election System

A complete intra-school election kiosk system for Sukoon Edu Village. Students walk up to the shared device, cast their ballot across all voting categories, and step away — all without individual login accounts.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/election-kiosk run dev` — run the frontend kiosk (port 22928)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Required env: `SESSION_SECRET` — JWT signing secret

## Default Admin PIN

The default admin PIN is **1234**. Change it immediately from the Admin Dashboard after first login.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind CSS, TanStack Query
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (v3), drizzle-zod
- Auth: bcryptjs (PIN hashing) + jsonwebtoken (admin sessions)
- File uploads: multer (stored at `artifacts/api-server/uploads/`)
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — Single source of truth for all API contracts
- `lib/db/src/schema/` — Drizzle table definitions (elections, categories, candidates, votes, kiosk_state, admin_settings)
- `artifacts/api-server/src/routes/` — Express route handlers (elections, categories, candidates, ballot, kiosk, admin, uploads)
- `artifacts/api-server/uploads/` — Uploaded candidate photos and party logos
- `artifacts/election-kiosk/src/` — React frontend (voter screen + admin panel)

## Architecture decisions

- **No voter login**: Uses single-use session tokens (UUIDs) per ballot — generated client-side, stored in votes table for deduplication. Prevents double-voting without requiring identity.
- **PIN security**: Admin PIN is bcrypt-hashed (cost 12) in the DB. Never stored in plaintext. JWT tokens (8h TTL) issued after successful PIN verification.
- **Kiosk lock model**: A single `kiosk_state` row controls locked/unlocked status. Voter screen polls every 3s to detect unlock. Admin must enter PIN to unlock for next voter.
- **File uploads**: Images stored server-side (not object storage) at `/api/uploads/`. 5MB limit, image MIME types only, UUID filenames prevent path traversal.
- **Cascading deletes**: DB foreign keys cascade deletions (election → categories → candidates → votes) ensuring no orphaned data.

## Product

- **Voter Screen** (`/`) — Kiosk ballot showing all active election categories and candidate cards. Submit → lock → thank-you screen. Polls for admin unlock.
- **Admin Login** (`/admin`) — 4-digit PIN pad. Default PIN: `1234`.
- **Admin Dashboard** (`/admin/dashboard`) — Live vote tallies, kiosk controls (Next Voter, Reset Votes), election summary stats.
- **Manage Elections** (`/admin/elections`) — Create elections, set status (Draft/Active/Paused/Completed).
- **Election Detail** (`/admin/elections/:id`) — Add/edit/delete categories and candidates with photo/logo upload.
- **Results View** (`/admin/elections/:id/results`) — Live auto-refreshing vote tallies per category.

## User preferences

_Populate as you build._

## Gotchas

- Run `pnpm --filter @workspace/api-spec run codegen` after any OpenAPI spec change before editing routes or the frontend.
- All `type: integer` in OpenAPI spec must be `type: number` — Orval generates `zod.int()` for `integer` which doesn't exist in Zod v3.
- The kiosk_state and admin_settings tables always have exactly one row (id=1). The seed script handles initialization.
- Uploads directory (`artifacts/api-server/uploads/`) must exist before starting the server — it's gitignored but created by the seed/startup.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
