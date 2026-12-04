<div align="center">

# Medecine HQ Algeria

**One trusted place for Algerian medical students to learn, practise and grow.**

Courses from verified teachers, QCM practice with explanations, progress tracking and a moderated
opportunities board, in French and Arabic.

[![CI](https://github.com/malek-bz09/medicineHQ/actions/workflows/ci.yml/badge.svg)](https://github.com/malek-bz09/medicineHQ/actions/workflows/ci.yml)

</div>

---

## Why

The resources medical students rely on (YouTube playlists, group chats, shared PDFs) are
scattered, unverified and untracked. Medecine HQ Algeria brings them into one home where every
account and every course is checked by a person before it goes live, and where students can see
how far they have come.

## What it does

| Role            | What they can do                                                                                                                                                                                           |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Student**     | Sign up with an enrollment card. Once validated: browse the catalogue by field, year and price, enroll, follow lessons, resume where they stopped, take graded QCMs with explanations, post opportunities. |
| **Teacher**     | Sign up with a diploma or professional number. Build courses (modules; video, slides, file, article, link and QCM lessons), set a price in DZD, and submit for review.                                     |
| **Admin**       | Review accounts, courses and opportunity posts (publish, or refuse with a comment), import YouTube playlists as free courses, and unlock paid courses for students who paid offline.                       |
| **Super admin** | Create admins and grant each one any of three permissions: review accounts, review courses, review opportunities.                                                                                          |

Highlights:

- **Validation gate.** Learning and publishing start only after an admin has checked the
  account's document. Documents are stored privately and opened through short-lived signed links.
- **Seven lesson types.** YouTube, uploaded video, slides, file or image, article, external link
  and QCM. Video lessons resume at the saved position and save progress as they play.
- **QCM practice.** Single and multiple-answer questions, graded at once, with an explanation per
  question, plus a QCM bank across published courses.
- **Paid courses without online payment (for now).** Prices are shown in DZD; an admin grants
  access after an offline payment. Online payment (CIB, Edahabia) is the first item on the roadmap.
- **French and Arabic.** Every interface string has both languages; Arabic uses a full
  right-to-left layout.

## Tech stack

| Layer   | Choice                                                                           |
| ------- | -------------------------------------------------------------------------------- |
| Web     | Next.js (App Router), React, TypeScript, Tailwind CSS, next-intl, TanStack Query |
| API     | Hono on Node.js, Better Auth, Drizzle ORM                                        |
| Data    | PostgreSQL; Cloudflare R2 (S3 API) for files; YouTube Data API; Resend for email |
| Shared  | `@mhq/contracts`: Zod schemas and types used by both the web app and the API     |
| Tooling | pnpm workspaces, Turborepo, Vitest, Playwright, ESLint, Prettier, GitHub Actions |

## Repository layout

```
apps/
  api/        Hono API: modules/ (catalog, learning, qcm, teaching, admin, super, …), db/, middleware/
  web/        Next.js app: app/[locale]/**, components/, lib/, i18n/
packages/
  contracts/  Zod schemas, enums and error codes shared by web and API (@mhq/contracts)
  config/     Shared tsconfig and ESLint configuration
e2e/          Playwright smoke tests
spec.md       Product and technical specification (source of truth)
```

The browser only talks to the web origin: Next.js rewrites `/api/*` to the API, so session
cookies stay same-origin.

## Getting started

### Prerequisites

- Node.js 22 or later
- pnpm 10 (`corepack enable`)
- Docker (for PostgreSQL, or for the full stack)

### 1. Install and configure

```bash
pnpm install
cp .env.example .env                              # API settings
cp apps/web/.env.example apps/web/.env.local      # web settings
```

The API validates every variable at start-up and refuses to boot if one is missing. The
placeholders in `.env.example` are enough to run locally; uploads, YouTube import and email need
real credentials (see [Environment](#environment)).

In `apps/web/.env.local`, keep `NEXT_PUBLIC_USE_MOCKS=false` to use the real API. When the
variable is unset the web app falls back to in-browser demo data.

### 2. Start PostgreSQL and prepare the database

```bash
docker compose up -d postgres
pnpm db:migrate
pnpm db:seed      # reference lists, opportunity labels, super admin, a system teacher and two sample courses
```

The seed creates the super admin from `SEED_SUPER_ADMIN_EMAIL` and `SEED_SUPER_ADMIN_PASSWORD`.

### 3. Run

```bash
pnpm dev
```

- Web: http://localhost:3000 (redirects to `/fr`; Arabic at `/ar`)
- API health: http://localhost:3001/health

In development, verification and password-reset links are written to the API log instead of
being emailed.

## Environment

The full list, with comments, is in [`.env.example`](./.env.example). The main groups:

| Variables                                                                                  | Purpose                                                          |
| ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| `DATABASE_URL`                                                                             | PostgreSQL connection                                            |
| `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `WEB_URL`                                         | Sessions; both URLs are the web origin                           |
| `S3_ENDPOINT`, `S3_BUCKET`, `S3_PUBLIC_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | Cloudflare R2: private documents and lesson files, public covers |
| `YOUTUBE_API_KEY`                                                                          | Playlist import                                                  |
| `RESEND_API_KEY`, `MAIL_FROM`, `MAIL_DRIVER`                                               | Transactional email                                              |
| `API_URL`, `NEXT_PUBLIC_USE_MOCKS`                                                         | Web: API location, real API vs demo data                         |

Never commit real values: `.env` files are git-ignored.

## Database

PostgreSQL with Drizzle ORM. Migrations live in `apps/api/drizzle/` and are committed.

```bash
pnpm db:generate   # after a schema change: generate a SQL migration
pnpm db:migrate    # apply migrations
pnpm db:seed       # idempotent seed
```

Never run `drizzle-kit push` against a shared environment.

## Testing

```bash
pnpm lint
pnpm typecheck
pnpm build
pnpm test          # Vitest: contracts + API
```

API tests that touch the database run only when `TEST_DATABASE_URL` points at a disposable
database. The test setup drops and re-migrates it on every run:

```bash
TEST_DATABASE_URL=postgres://mhq:mhq@localhost:5432/mhq_test pnpm test
```

Playwright smoke tests: `pnpm --filter e2e install:browsers`, then `pnpm test:e2e`.

## Docker

One Dockerfile per app plus a Compose stack (PostgreSQL, API, web):

```bash
docker compose up --build
docker compose run --rm api pnpm db:seed
docker compose down        # add -v to drop the database volume
```

The API image runs migrations before it starts. The web image builds Next.js in standalone mode;
`API_URL` is baked into the `/api/*` rewrite at build time, so pass it as a build argument.

## Project status

The MVP course loop is built: authentication and validation, onboarding, catalogue, enrollment,
lesson player and progress, QCMs and the QCM bank, the teacher course builder and submission,
course and account review, paid-course grants, opportunities and moderation, the admin dashboard
and admin team management.

Still in progress:

- Some admin sections (payments, payouts, commissions, reports) and parts of the teacher
  workspace (revenue, live sessions, publications) show demo data; they belong to later releases.
- The standalone QCM builder screen and the account actions on the admin account page.
- Production deployment.

## Roadmap

1. **Pilot:** production deploy, online payment with CIB and Edahabia, a closed pilot with one
   academic year and a few validated teachers.
2. **Next:** teacher earnings and payouts, books, live sessions, course suggestions.
3. **Later:** an English interface and mobile apps.

## Contributing

- Read [`spec.md`](./spec.md) first; it is the source of truth for behaviour and API contracts.
- Work happens on short branches from `dev` (`feat/`, `fix/`, `docs/`, `chore/` + issue number),
  one pull request per issue into `dev`. `main` receives `dev` at release points.
- Commits follow [Conventional Commits](https://www.conventionalcommits.org/) with the scopes
  `api`, `web`, `contracts`, `e2e`, `ci` and `docs`.
- Contracts first: add or change the Zod schema in `@mhq/contracts`, then the endpoint, then the
  screen.
- CI runs lint, typecheck, build and tests on every pull request; keep it green.

## License

No license has been chosen yet, so all rights are reserved by the authors. Open an issue if you
would like to reuse part of the code.
