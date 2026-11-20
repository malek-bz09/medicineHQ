# Medicine HQ Algeria — MVP

Monorepo for the Medicine HQ Algeria MVP. The product and technical source of truth is
[`spec.md`](./spec.md); this repository currently contains the project skeleton, shared
tooling and Docker setup.

## Architecture

| Workspace            | What                                                                      | Dev URL               |
| -------------------- | ------------------------------------------------------------------------- | --------------------- |
| `apps/web`           | Next.js App Router (React, TypeScript, Tailwind, shadcn/ui)               | http://localhost:3000 |
| `apps/api`           | Hono API on Node.js (Drizzle ORM, Better Auth)                            | http://localhost:3001 |
| `packages/contracts` | Shared Zod schemas, inferred types, enums, error codes (`@mhq/contracts`) | —                     |
| `packages/config`    | Shared tsconfig bases and ESLint config                                   | —                     |
| `e2e`                | Playwright smoke tests                                                    | —                     |

The browser only talks to the web domain. Next.js rewrites `/api/*` to `API_URL`, so cookies
stay same-origin (spec §3).

```
apps/
  api/         src/{index,env,errors}.ts · lib/ · db/ · middleware/ · modules/ · services/
  web/         src/app/[locale]/** · components/ · lib/ · i18n/ · messages/{fr,ar}.json
packages/
  contracts/   src/{common,enums,auth,catalog,teaching,qcm,learning,opportunities,admin}.ts
  config/      tsconfig/{base,node,nextjs}.json · eslint/base.mjs
e2e/           playwright.config.ts · tests/
```

## Prerequisites

- Node.js >= 22
- pnpm 10 (`corepack enable`)
- Docker + Docker Compose (optional, for the full stack)

## Local setup

```bash
pnpm install
cp .env.example .env      # fill in real values when the integrations are ready
pnpm dev                  # contracts (watch) + web + api
```

Open http://localhost:3000 (redirects to `/fr`). The API health check is
http://localhost:3001/health.

The API validates every environment variable with Zod at boot and refuses to start if one is
missing (spec §10). The placeholders in `.env.example` are enough to run the skeleton locally.

## Database

PostgreSQL + Drizzle ORM. Migrations live in `apps/api/drizzle/` and are committed.

```bash
pnpm db:generate   # change schema → generate SQL migration
pnpm db:migrate    # apply migrations
pnpm db:seed       # idempotent seed: reference lists (placeholders), labels, super admin, system teacher, sample course
pnpm --filter @mhq/api auth:generate   # regenerate Better Auth tables (schema/auth.ts)
```

After `auth:generate`, re-apply the Postgres enums on `user.role`, `user.status` and `user.locale`
in `schema/auth.ts` (the CLI emits plain text columns).

API database tests run only when `TEST_DATABASE_URL` points at a disposable database (CI provides
one). The test setup drops and re-migrates its `public` schema on every run:

```bash
TEST_DATABASE_URL=postgres://mhq:mhq@localhost:5432/mhq_test pnpm test
```

Never run `drizzle-kit push` against staging or production (spec §10).

## Docker

The repository ships one Dockerfile per app plus a Compose stack (Postgres + API + web).

```bash
docker compose up --build        # full stack
docker compose run --rm api pnpm db:seed
docker compose down              # stop
docker compose down -v           # stop and drop the Postgres volume
```

- **api** image builds `@mhq/contracts` then `@mhq/api`, and runs `dist/db/migrate.js` before
  `dist/index.js` (the same order as Railway's pre-deploy command).
- **web** image builds Next.js in `standalone` mode. `API_URL` is baked into the `/api/*`
  rewrite at build time, so pass it as a build arg (`http://api:3001` in Compose).
- Compose injects placeholder integration values; put real secrets in a root `.env` file
  (Compose reads it automatically) or in your hosting provider.

## Scripts

| Command                        | Description                                                            |
| ------------------------------ | ---------------------------------------------------------------------- |
| `pnpm dev`                     | Run contracts watch + web + api through Turborepo                      |
| `pnpm build`                   | Build every workspace                                                  |
| `pnpm lint` / `pnpm typecheck` | Lint / type-check every workspace                                      |
| `pnpm test`                    | Vitest unit tests (contracts + API)                                    |
| `pnpm test:e2e`                | Playwright smoke tests (requires `pnpm --filter e2e install:browsers`) |
| `pnpm format`                  | Prettier                                                               |

## Status

The admin and super-admin dashboard UI is available under `/fr/admin` and `/ar/admin`.
Its review queues and operations currently use demo data because the API admin modules are
still stubs. In mock-auth mode, admins created by a super admin can sign in with the created
credentials; those demo accounts are stored in the browser. The production admin-creation,
review, and permission APIs still need to be implemented before these mock actions can manage
real accounts or content. Admin route visibility is also enforced in the UI; sensitive API
operations must continue to enforce permissions server-side.

For a local mock-mode preview, sign in with `superadmin@medhq.demo` and `DemoAdmin123!`.
This demo-only super-admin account is not valid when mock auth is disabled and must not be used
for production access.

Other routes and services may still be scaffolded with TODOs that point at the matching
section of `spec.md`. Features land feature by feature, contract first.
