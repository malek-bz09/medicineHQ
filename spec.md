# Medecine HQ Algeria — MVP Technical Spec

> Milestones: Phase 1 · Demo on staging (2026-11-20) · Phase 2 · Final on production (2026-12-06) · Product context: MVP PRD
> Owners: Backend — [you] · Frontend — [teammate]
> Status: v2 (2026-11-11), aligned with the GitHub backlog. Where the PRD disagrees (e.g. paid courses), this spec wins.

This spec is the source of truth for the MVP. It is written for both developers and AI coding agents (Claude Code). Anything not listed in §1 is out of scope: do not build it.

---

## 1. Scope

### In (launch, 2026-12-06)

- **Accounts:** sign-up with email verification, then an onboarding step. Students give their university, major and academic year and upload their enrollment card; teachers give their specialty and a diploma or professional serial number. An admin validates each account.
- **Courses are theoretical or practical** (§7). Theoretical courses are open to every onboarded student; a practical course names an academic year and only students in that year or above can open it.
- **Students:** browse courses by category, field, format and year, enroll, follow lessons (YouTube video, slides, article, file, QCM), take QCMs and see their score with explanations, track progress, "Continue learning".
- **QCM bank:** every QCM lesson of a published course is also listed on its own page and can be started directly (§7).
- **Teachers:** build courses (modules → lessons) and QCMs with a form builder, submit for review, read the admin's comment, resubmit.
- **Opportunities:** students and teachers submit a title, description and label. An admin approves each post before it goes live. Everyone can browse and filter published posts.
- **Admins:** review accounts, courses (QCMs included) and opportunities, each only within the permissions the super admin granted. Import YouTube playlists as courses, suspend users, see counts for their queues.
- **Super admin:** creates admins and grants each one any of three permissions: review accounts, review courses and QCMs, review opportunities.
- **Languages:** French (default) and Arabic (RTL).

### Out (fast follow, in this order)

1. Payments (CIB/Edahabia), paid courses, purchase history, teacher earnings and payouts
2. Books: admins add books for sale; students and teachers buy them
3. Live sessions, timed exam mode for QCMs, images in QCM questions
4. Mini chatbot that suggests videos and courses
5. Student Q&A, reviews, certificates, English UI, native apps

**All courses are free at launch.** The `price_dzd` column exists (default 0) but is never shown or editable in the UI.

---

## 2. Stack

| Layer | Choice |
|---|---|
| Monorepo | Turborepo + pnpm workspaces |
| Frontend | Next.js (App Router), React, TypeScript, Tailwind, shadcn/ui, TanStack Query, react-hook-form + zodResolver, next-intl, Better Auth React client |
| Backend | Hono on Node.js (`@hono/node-server`), TypeScript, `@hono/zod-validator`, Better Auth |
| Database | PostgreSQL + Drizzle ORM, migrations with drizzle-kit |
| Shared | `@mhq/contracts`: Zod schemas, inferred types, enums, error codes |
| Files | Cloudflare R2 (S3 API), presigned uploads and downloads |
| Email | Resend |
| External | YouTube Data API v3 (playlist import), YouTube IFrame Player API (progress) |
| Hosting | Web on Vercel; API + Postgres on Railway; EU regions (closest to Algeria) |
| Tests | Vitest (API), Playwright smoke tests (end to end), GitHub Actions |

Use the latest stable version of each package at kickoff; the lockfile pins them.

### Repo layout

```
apps/
  web/          Next.js app (App Router)      → localhost:3000
  api/          Hono API                      → localhost:3001
packages/
  contracts/    Zod schemas + types shared by web and api (ESM, built with tsup)
  config/       shared tsconfig + eslint
e2e/            Playwright smoke tests
turbo.json      `pnpm dev` runs contracts (watch) + web + api together
```

---

## 3. Architecture

```
Browser ──► app.<domain>   Vercel · Next.js
               │
               ├── rewrite /api/* ──────────────┐
               └── server components ───────────┤  API_URL, cookie forwarded
                                                ▼
                                   Railway · Hono API ──► Postgres (Railway)
                                       ├──► R2 (signs upload and download URLs)
                                       ├──► YouTube Data API v3
                                       └──► Resend
Browser ──► R2   presigned PUT (uploads) · signed GET (documents, slides, files)
```

- The browser only calls the web domain. Next.js rewrites `/api/:path*` to `API_URL`, so API calls are same-origin: no CORS, and the Better Auth cookie lives on the web domain.
- Server components and route handlers call `API_URL` directly and forward the incoming `cookie` header.
- Better Auth: `baseURL` = `WEB_URL`, `trustedOrigins` = [`WEB_URL`].
- R2 bucket CORS allows PUT and GET from `WEB_URL`.
- Environments: `staging` and `production`. Vercel preview deploys per PR point at the staging API.

---

## 4. Auth and access

### Roles

| Role | How the account is created |
|---|---|
| Student | Self sign-up, then onboarding: university, major, academic year, enrollment card (jpg/png/pdf, ≤ 5 MB) |
| Teacher | Self sign-up, then onboarding: specialty, diploma file **or** professional serial number |
| Admin | Created by the super admin with one or more permissions |
| Super admin | Seed script only |

### Sign-up flow

1. Sign-up form (name, email, password, role: student or teacher) calls the Better Auth client's email sign-up. A `databaseHooks.user.create.before` hook rejects any role other than `student` or `teacher`.
2. Better Auth sends a verification email. Sign-in is blocked until the email is verified. Until a sending domain exists (Phase 1), the API writes the verification link to its log instead of emailing it; this happens only in development and staging, never in production.
3. After verifying and signing in, the user has status `incomplete`, and every page redirects to `/onboarding`. They fill in their profile, upload their document (§8), and submit `POST /me/onboarding` → status `pending`.
4. An admin validates or refuses with a comment. A refused user uploads a new document → back to `pending`.

`status` values: `incomplete` → `pending` → `validated` or `refused`. Any account can be set to `suspended` (cannot use the app).

### Admin permissions

| Permission | Lets the admin |
|---|---|
| `review_accounts` | validate, refuse, suspend and unsuspend students and teachers |
| `review_courses` | publish, refuse and unpublish courses (QCMs included); import YouTube playlists |
| `review_opportunities` | publish, refuse and remove opportunity posts |

The super admin has all three permissions plus admin management: create admins, grant and revoke permissions, deactivate admins. An admin with no permissions can sign in but sees an empty dashboard.

### Sessions (Better Auth)

- Email and password, using Better Auth's default password hashing.
- Sessions are stored in Postgres and sent as an httpOnly cookie on the web domain (`SameSite=Lax`, `Secure` in production). Lifetime 30 days, refreshed daily while active.
- `requireEmailVerification: true`. Verification and password-reset emails go through Resend.
- Better Auth's built-in rate limiter protects `/api/auth/*`.
- `role`, `status` and `locale` are Better Auth additional fields on `user`. `status` is not client-writable. Roles, status and permissions live in our own columns and table (not Better Auth's admin plugin), so one middleware model covers everything.
- Suspending a user sets `status = suspended` and deletes all of their rows in `session`.
- Admin and super admin routes reject sessions created more than 12 hours ago; the admin signs in again.
- Our non-GET routes reject requests whose `Origin` is not `WEB_URL`.

### Middleware (Hono)

- `session` (global): calls `auth.api.getSession({ headers })`, then loads role, status and permissions from the DB and sets `c.var.user` (or `null`). Validation, suspension and permission changes apply on the next request.
- `requireAuth` · `requireOnboarded` (status is not `incomplete`) · `requireValidated` · `requireRole('teacher' | 'super_admin')` · `requirePermission('review_accounts' | 'review_courses' | 'review_opportunities')`. The super admin passes every permission check.

### Access matrix

| Action | Visitor | Student pending/refused | Student validated | Teacher pending/refused | Teacher validated | Admin | Super admin |
|---|---|---|---|---|---|---|---|
| Browse catalogue, course pages, published opportunities | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Enroll, follow lessons, take QCMs | — | ✓ | ✓ | — | — | ✓ (any course) | ✓ (any course) |
| Submit an opportunity | — | — | ✓ | — | ✓ | — | — |
| Draft courses and QCMs | — | — | — | ✓ | ✓ | — | — |
| Submit a course for review | — | — | — | — | ✓ | — | — |
| Review queues | — | — | — | — | — | per permission | all |
| Manage admins | — | — | — | — | — | — | ✓ |

`incomplete` accounts can only reach onboarding and their account page. Pending students can follow every course because all courses are free at launch. Once payments ship, buying requires `validated`.

"Enroll, follow lessons, take QCMs" is further limited for students by the year rule (§7): a practical course needs `student.academic_year ≥ course.academic_year`, otherwise `YEAR_REQUIRED`. The year declared at onboarding is enough; validation is not required. Admins bypass the rule.

---

## 5. Data model (Postgres + Drizzle)

`?` = nullable · `→` = foreign key · enums are Postgres enums · our tables use `uuid` ids (`gen_random_uuid()`); foreign keys to `user` use the same type as `user.id` · timestamps are `timestamptz`.

```
user               Better Auth table (id, name, email, emailVerified, image, createdAt, updatedAt)
                   + role(student|teacher|admin|super_admin)
                   + status(incomplete|pending|validated|refused|suspended) default incomplete
                   + locale(fr|ar) default fr
session · account · verification
                   Better Auth tables, generated with its CLI; do not rename their fields

universities       id · slug unique · name_fr · name_ar
majors             id · slug unique · name_fr · name_ar
student_profiles   user_id pk→user · university_id→universities · major_id→majors
                   · academic_year smallint · enrollment_card_key
teacher_profiles   user_id pk→user · credential_type(diploma|professional_number)
                   · diploma_key? · professional_number? · specialty · bio?
admin_permissions  pk(user_id→user, permission(review_accounts|review_courses|review_opportunities))
                   · granted_by→user · created_at
account_reviews    id · user_id→user · decision(validated|refused|suspended|unsuspended) · comment?
                   · reviewed_by→user · created_at

fields             id · slug unique · name_fr · name_ar
courses            id · slug unique · title · description · field_id→fields
                   · category(theoretical|practical) · academic_year? (1–7; CHECK: required when practical)
                   · format(video|slides|article|qcm|mixed) · author_id→user
                   · source(teacher|youtube_playlist) · youtube_playlist_id? unique
                   · status(draft|pending_review|published|refused) · cover_key?
                   · price_dzd int default 0 · published_at? · created_at · updated_at
course_reviews     id · course_id→courses · decision(published|refused|unpublished) · comment?
                   · reviewed_by→user · created_at
modules            id · course_id→courses · title · position
lessons            id · module_id→modules · title · type(youtube|slides|article|file|qcm) · position
                   · youtube_video_id? · duration_sec? · file_key? · article_body? (markdown) · created_at

qcm_questions      id · lesson_id→lessons · position · text · kind(single|multiple) · explanation?
qcm_options        id · question_id→qcm_questions · position · text · is_correct boolean
qcm_attempts       id · user_id→user · lesson_id→lessons
                   · answers jsonb ({ [questionId]: optionId[] }) · score · total · submitted_at

enrollments        pk(user_id, course_id) · enrolled_at · last_lesson_id? · last_accessed_at
lesson_progress    pk(user_id, lesson_id) · position_sec default 0 · completed_at? · updated_at

opportunity_labels id · slug unique · name_fr · name_ar
opportunities      id · author_id→user · title · description · label_id→opportunity_labels
                   · status(pending|published|refused|removed) · review_comment?
                   · reviewed_by? · published_at? · created_at · updated_at
```

`student_profiles.academic_year` is 1–7.

Indexes: `courses(status, field_id)`, `courses(status, category, academic_year)`, `modules(course_id, position)`, `lessons(module_id, position)`, `qcm_questions(lesson_id, position)`, `qcm_attempts(user_id, lesson_id)`, `opportunities(status, created_at desc)`.

**Seed script** (`pnpm --filter api db:seed`, idempotent):
- `fields`, `universities`, `majors`: lists provided by the team; placeholder lists until they arrive (§14)
- `opportunity_labels`: freelance, internship, seminar, volunteering, job, conference
- super admin from `SEED_SUPER_ADMIN_EMAIL` / `SEED_SUPER_ADMIN_PASSWORD`, created through Better Auth's server API, then set to `super_admin`, `validated`, email verified
- system teacher "Medecine HQ Algeria" (`validated`), the author of every imported playlist course

---

## 6. API

**Conventions**
- All paths below are relative to `/api`.
- REST + JSON, camelCase. Every request and response body has a schema in `@mhq/contracts`.
- Errors: `{ statusCode, code, message, details? }`. `code` comes from the `ErrorCode` enum in contracts (e.g. `ACCOUNT_PENDING`, `ONBOARDING_REQUIRED`, `NOT_ENROLLED`, `INVALID_STATE`, `ALREADY_IMPORTED`, `MISSING_PERMISSION`, `INVALID_UPLOAD`, `YEAR_REQUIRED`). Full list: `VALIDATION`, `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, plus the codes above.
- Lists: `?page=1&pageSize=20` → `{ items, total, page, pageSize }`.

### Auth, onboarding and profile

| Method | Path | Access | Notes |
|---|---|---|---|
| — | `/auth/*` | Better Auth | sign-up, sign-in, sign-out, session, email verification, password reset; the web app calls these through the Better Auth client |
| GET | `/universities` · `/majors` | public | for onboarding selects |
| POST | `/uploads` | auth | `{ purpose: document \| lesson_file \| cover, contentType, size }` → presigned PUT URL + key (§8) |
| POST | `/me/onboarding` | `incomplete` user | student: `universityId, majorId, academicYear (1–7), documentKey` · teacher: `specialty` + `diplomaKey` or `professionalNumber` → `pending`. In Phase 1 (before uploads ship) `documentKey` / `diplomaKey` are optional; they become required with uploads (Phase 2) |
| GET | `/me` | auth | user, role, status, permissions[], profile, latest review comment |
| PATCH | `/me` | auth | name, locale. Never `academicYear` (students cannot change their year in the MVP; it would bypass the year rule) |
| POST | `/me/document` | `refused` user | new `documentKey` (or `professionalNumber`) → `pending` |

### Catalogue (public)

| Method | Path | Notes |
|---|---|---|
| GET | `/fields` | |
| GET | `/courses` | filters: `category`, `fieldId`, `format`, `academicYear`, `authorId`, `q`; `sort=newest`; published only |
| GET | `/courses/:slug` | detail + curriculum (lesson titles and types only; never video IDs, files or QCM content), `category` and required year; for a signed-in user also `canAccess` and `lockedReason` (`YEAR_REQUIRED`) |
| GET | `/teachers/:id` | public profile + published courses |
| GET | `/qcms` | QCM bank: QCM lessons of published courses with lesson id, title, question count and course `{ slug, title, category, academicYear, field }`; filters `fieldId`, `category`, `academicYear`, `q`; never questions or options |

### Learning (onboarded student or admin)

| Method | Path | Notes |
|---|---|---|
| POST | `/courses/:id/enroll` | idempotent; applies the year rule (`YEAR_REQUIRED`) |
| GET | `/me/enrollments` | courses + progress % |
| GET | `/me/continue` | last lesson to resume, or null |
| GET | `/lessons/:id` | enrolled only. Video ID, signed file URL or article body, plus saved `positionSec`. For QCM lessons: questions and options **without** `isCorrect` or explanations, plus the best previous score |
| PUT | `/lessons/:id/progress` | `{ positionSec?, completed? }` (not used for QCM lessons) |
| POST | `/lessons/:id/qcm/attempts` | `{ answers }` → graded result: score, total, correct option IDs and explanation per question |
| GET | `/lessons/:id/qcm/attempts` | own previous attempts (score, total, date) |

### Teacher

| Method | Path | Notes |
|---|---|---|
| GET | `/teacher/courses` | own courses, all statuses, latest review comment |
| POST | `/teacher/courses` | create draft: title, description, field, format, category, `academicYear` (required when practical), optional cover |
| GET / PATCH / DELETE | `/teacher/courses/:id` | edit blocked while `pending_review`; delete only drafts |
| POST | `/teacher/courses/:id/modules` | |
| PATCH / DELETE | `/teacher/modules/:id` | |
| POST | `/teacher/modules/:id/lessons` | any lesson type, including `qcm` |
| GET / PATCH / DELETE | `/teacher/lessons/:id` | GET includes full QCM with correct answers for the author |
| PUT | `/teacher/lessons/:id/qcm` | saves the whole question set from the form builder in one request |
| PUT | `/teacher/courses/:id/order` | full ordering of modules and lessons |
| POST | `/teacher/courses/:id/submit` | validated teacher, ≥ 1 lesson, every QCM lesson has ≥ 1 question |

### Admin (each route requires the listed permission; the super admin passes all)

| Method | Path | Permission | Notes |
|---|---|---|---|
| GET | `/admin/stats` | any admin | counts only for the queues this admin can see |
| GET | `/admin/accounts` | `review_accounts` | filters: `role`, `status`; oldest pending first |
| GET | `/admin/accounts/:id` | `review_accounts` | profile + signed URL for the document |
| POST | `/admin/accounts/:id/validate` | `review_accounts` | |
| POST | `/admin/accounts/:id/refuse` | `review_accounts` | `{ comment }` required |
| POST | `/admin/accounts/:id/suspend` · `/unsuspend` | `review_accounts` | suspend deletes all sessions |
| GET | `/admin/courses` | `review_courses` | filter: `status`; oldest pending first |
| GET | `/admin/courses/:id` | `review_courses` | full course, including QCM answers and explanations |
| POST | `/admin/courses/:id/publish` | `review_courses` | |
| POST | `/admin/courses/:id/refuse` | `review_courses` | `{ comment }` required |
| POST | `/admin/courses/:id/unpublish` | `review_courses` | `{ comment }` → back to `draft` |
| POST | `/admin/courses/import-playlist` | `review_courses` | `{ playlistUrl, fieldId, academicYear? }` |
| GET | `/admin/opportunities` | `review_opportunities` | filter: `status`; oldest pending first |
| POST | `/admin/opportunities/:id/publish` | `review_opportunities` | |
| POST | `/admin/opportunities/:id/refuse` | `review_opportunities` | `{ comment }` required |
| POST | `/admin/opportunities/:id/remove` | `review_opportunities` | `{ reason }`; published → removed |

### Super admin

| Method | Path | Notes |
|---|---|---|
| GET | `/super/admins` | admins with their permissions |
| POST | `/super/admins` | `{ email, name, permissions[] }`: creates the user through Better Auth's server API with a random password, sets `admin`, `validated`, email verified, grants permissions, then sends a password-reset email as the invite |
| PUT | `/super/admins/:id/permissions` | `{ permissions[] }` replaces the set |
| POST | `/super/admins/:id/deactivate` | suspends the admin and deletes their sessions |

### Opportunities

| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/opportunity-labels` | public | |
| GET | `/opportunities` | public | `published` only; filter: `labelId`; newest first |
| GET | `/me/opportunities` | auth | own posts, all statuses, with review comment |
| POST | `/opportunities` | validated student or teacher | `{ title, description, labelId }` → `pending` |
| PATCH | `/opportunities/:id` | author | only while `pending` or `refused`; saving a refused post sets it back to `pending` |
| DELETE | `/opportunities/:id` | author | |

---

## 7. Business rules

### Course categories and the year rule

- Every course is `theoretical` or `practical`. A practical course must name an `academic_year` (1–7); the database enforces it with a CHECK constraint and the contracts schema with a refine.
- Theoretical courses are open to every onboarded student.
- A practical course is open only to students whose `student_profiles.academic_year ≥ courses.academic_year`; otherwise the API answers 403 `YEAR_REQUIRED`. The declared year is enough (validation is not required). Admins bypass the rule.
- One `assertCourseAccess(user, course)` check is reused by enrollment, lesson content, progress and QCM attempt routes.
- Students cannot change their academic year in the MVP (no self-edit, no admin edit).
- Imported playlist courses are `theoretical`.

### QCM bank

- Every QCM lesson of a published course is listed in the bank (`GET /qcms`, page `/qcm`). The list never contains questions or options.
- Opening a bank QCM (`/qcm/[lessonId]`) enrolls the student in the parent course first (web calls `POST /courses/:id/enroll`), then renders the QCM player; the API does not auto-enroll. Access rules (enrollment + year rule) are unchanged, so attempts count for the parent course's progress.
- Random mixed quizzes across QCMs are out of scope.

### Course lifecycle

```
draft ──submit──► pending_review ──publish──► published
  ▲                     │                        │
  │                  refuse (comment)       unpublish (comment)
  │                     ▼                        │
  └──── teacher edits ◄─ refused                 ▼
                                               draft
```

- Submit requires a validated teacher, at least one lesson, and at least one question in every QCM lesson.
- QCMs are lessons inside a course and are reviewed with it. Reviewers see correct answers and explanations.
- Teachers cannot edit a course or its QCMs while it is `pending_review`.
- Edits to a published course go live immediately (MVP decision). An admin can unpublish at any time. Versioned re-review comes later.
- Imported playlist courses are created `published`, authored by the system teacher.

### QCMs

- **Builder constraints** (one shared Zod schema, enforced on both sides): 1–100 questions per QCM; 2–6 options per question; `single` questions have exactly one correct option; `multiple` questions have at least one.
- The builder saves the whole question set in one `PUT`, inside a transaction (delete old questions and options, insert new ones). Changing a published QCM does not delete past attempts.
- **Answers stay on the server.** Student-facing responses never include `isCorrect` or explanations until the student submits an attempt.
- **Grading** happens on the server. A question is correct only if the selected options exactly match the correct ones (all-or-nothing for multiple-answer questions). Score = correct questions ÷ total.
- Attempts are unlimited and each one is stored. The result shows the score, the student's answers, the correct options and each explanation.
- The first submitted attempt marks the QCM lesson complete for progress.
- No timer in the MVP.

### Opportunity lifecycle

```
pending ──publish──► published ──remove (reason)──► removed
   │  ▲
refuse │ author edits and saves
(comment) │
   ▼  │
 refused
```

- Only validated students and teachers can submit. Limit: 5 submissions per user per day.
- Only `published` posts appear publicly. Authors see their own posts in every status, with the admin's comment.
- Authors can delete their own posts in any status.

### Playlist import

1. An admin with `review_courses` pastes a playlist URL and picks a field (and optionally an academic year).
2. The API reads the `list=` id, calls `playlistItems.list` (50 per page, all pages), then `videos.list` (`contentDetails`) for durations.
3. Private and deleted videos are skipped.
4. The API creates one course (`category: theoretical`, `format: video`, `source: youtube_playlist`, `status: published`, `price_dzd: 0`), one module, and one lesson per video in playlist order.
5. Importing the same playlist again returns `ALREADY_IMPORTED`.

### Progress

- **YouTube lessons:** the web player sends `{ positionSec }` every 15 s while playing and on pause. On the ENDED event it sends `{ completed: true }`. The API also marks the lesson complete when `positionSec ≥ 0.9 × durationSec`.
- **Slides, article, file:** a "Mark as complete" button sends `{ completed: true }`.
- **QCM:** complete on first submitted attempt.
- Course progress = completed lessons ÷ total lessons (computed, never stored).
- Every progress write and QCM attempt updates `enrollments.last_lesson_id` and `last_accessed_at`. "Continue learning" opens that lesson, or the first unfinished one.
- The video player resumes at the saved `positionSec`.

### Video IDs and files

`youtube_video_id` and file URLs never appear in catalogue or course-detail responses. Only `GET /lessons/:id` returns them, and only to enrolled users and admins. Unlisted YouTube links can still be shared once a student has them; that risk is accepted for the MVP.

### Review queues

Accounts, courses and opportunities each have their own queue, oldest pending first. Every decision is recorded with the reviewing admin's ID (`account_reviews`, `course_reviews`, `opportunities.reviewed_by`).

### Emails (Resend, in the user's locale)

Email verification · password reset · account validated · account refused (with comment) · course published · course refused (with comment) · opportunity published · opportunity refused (with comment) · admin invite (set password, lists granted permissions).

---

## 8. Files

Every upload goes straight from the browser to R2:

1. The client calls `POST /uploads` with the purpose, content type and size.
2. The API checks the caller may upload for that purpose and returns a presigned PUT URL and a key under the right prefix.
3. The browser PUTs the file to R2, then sends the key with the form (onboarding, lesson, cover).
4. Before saving a key, the API checks the object with `HeadObject`: it exists, sits under the caller's prefix, and its size and type are within limits. Otherwise it returns `INVALID_UPLOAD`.

| Purpose | Key prefix | Who can upload | Allowed | Read access |
|---|---|---|---|---|
| `document` | `documents/<userId>/` | the user, while `incomplete` or `refused` | jpg/png/pdf · ≤ 5 MB | admins with `review_accounts`, signed GET (5 min) |
| `lesson_file` (slides) | `courses/<courseId>/` | the course author | **PDF only** · ≤ 50 MB | enrolled users, author, admins with `review_courses` · signed GET (5 min) |
| `lesson_file` (file) | `courses/<courseId>/` | the course author | pdf/pptx/docx · ≤ 50 MB | same as slides |
| `cover` | `covers/` | the course author | jpg/png/webp · ≤ 2 MB | public |

Slides display in the browser's PDF viewer (iframe on the signed URL). Other files are downloads.

---

## 9. Frontend (`apps/web`, Next.js) — owner: [teammate]

### Routes (under `app/[locale]/`, locales `fr` and `ar`)

| Area | Routes |
|---|---|
| Public | `/` (previews: theoretical courses, practical courses, QCM bank, latest 3 opportunities) · `/courses` (Theoretical / Practical tabs, "Year N+" badges) · `/courses/[slug]` · `/teachers/[id]` · `/qcm` · `/qcm/[lessonId]` · `/opportunities` · `/login` · `/register` · `/verify-email` · `/forgot-password` · `/reset-password` |
| Onboarding | `/onboarding` (role-specific form + document upload) |
| Learner | `/learn` (Continue learning + my courses) · `/learn/[courseSlug]/[lessonId]` (player; QCM lessons render the QCM player and results) · `/account` (status, review comment, re-upload, language) · `/opportunities/new` · `/me/opportunities` |
| Teacher | `/teach` · `/teach/courses/new` · `/teach/courses/[id]` (details + curriculum builder) · `/teach/courses/[id]/lessons/[lessonId]/qcm` (QCM builder) · `/teach/courses/[id]/preview` |
| Admin | `/admin` · `/admin/accounts` · `/admin/accounts/[id]` · `/admin/courses` · `/admin/courses/[id]` · `/admin/import` · `/admin/opportunities` · `/admin/opportunities/[id]` |
| Super admin | `/admin/team` (admins and their permissions) |

### Data and auth

- **Public pages** (landing, catalogue, course detail, teacher profile, opportunities) are Server Components that fetch from `API_URL`, so they render for search engines.
- **Signed-in and interactive screens** (player, builders, admin queues, forms) are client components using TanStack Query against `/api/*`. All query keys live in one `queryKeys` object; a thin `api` fetch wrapper maps API errors to `ErrorCode`.
- **Auth:** the Better Auth React client handles sign-up, sign-in, sign-out, email verification and password reset. Protected layouts (`/onboarding`, `/learn`, `/teach`, `/admin`) call `GET /api/me` on the server with the forwarded cookie and redirect by status, role and permissions. `middleware.ts` only does a quick redirect to `/login` when no session cookie exists.
- The admin navigation shows only the sections the admin's permissions allow. Pending or refused users see a status banner with the admin's comment.
- **Before an endpoint exists**, build against typed fixtures from `@mhq/contracts` so frontend work never waits on backend.

### QCM builder (teacher)

- One react-hook-form form with nested `useFieldArray` (questions → options), validated by the shared Zod schema from `@mhq/contracts`.
- Per question: text, single/multiple toggle, options (add/remove, 2–6), mark correct (radio for single, checkboxes for multiple), optional explanation.
- Question actions: add, duplicate, delete, move up/down.
- Explicit "Save" button calling `PUT /api/teacher/lessons/:id/qcm`, with an unsaved-changes warning on leave.
- "Preview" renders the QCM exactly as a student sees it.

### QCM player (student)

- One question per screen with question number, Previous / Next, a question grid to jump around, and "Flag for review".
- Submit shows how many questions are unanswered and asks for confirmation.
- Results: score, then every question with the student's answer, the correct options and the explanation. "Retake" starts a fresh attempt.

### Rules

- **RTL from day one.** `app/[locale]/layout.tsx` sets `<html lang dir>` from the locale. Use only logical Tailwind utilities (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`); never `ml-`, `mr-`, `left-`, `right-`, `text-left`. Flip directional icons with `rtl:rotate-180`. Wrap the app in Radix `DirectionProvider`. Put `dir="auto"` on user-written text (titles, descriptions, articles, QCM questions and options) so mixed Arabic/Latin medical terms render correctly.
- **i18n:** next-intl with locale-prefixed routes (`/fr/...`, `/ar/...`, default `fr`); messages in `messages/{fr,ar}.json`. No hardcoded UI strings. Course and QCM content is shown as the author wrote it, never translated.
- **Theme:** brief tokens as CSS variables for shadcn — primary `#2563EB`, deep primary `#142B4D`, light primary `#EFF6FF`, background `#F8FAFC`, surface `#FFFFFF`, text `#172033`, muted text `#64748B`, border `#E2E8F0`, success `#16A34A`, warning `#D97706`, error `#DC2626`.
- **Fonts** via `next/font`: Inter (body), Sora (headings). Neither covers Arabic, so `ar` uses Noto Sans Arabic until the designer picks one (§14).
- **Designs:** Figma is in progress. Build flows and data first with shadcn defaults and the tokens above; restyle screens as Figma frames land. Every screen ships loading, empty and error states.
- **Navigation:** Home · Courses · QCM · Opportunities · My learning, plus Teach or Admin by role.
- **Forms:** react-hook-form + `zodResolver` with schemas imported from `@mhq/contracts`. Onboarding uses searchable selects for university and major.
- **YouTube player:** IFrame Player API wrapped in one `<YoutubeLesson>` client component that handles resume and progress reporting.

---

## 10. Backend (`apps/api`, Hono) — owner: [you]

### Structure

```
apps/api/src/
  index.ts          Hono app: global middleware, Better Auth handler on /api/auth/*, route mounting, onError
  env.ts            Zod-validated environment
  lib/auth.ts       Better Auth config (Drizzle adapter, additional fields, hooks, emails)
  db/
    client.ts       Drizzle client
    schema/         auth.ts (generated by Better Auth CLI) + one file per area
    seed.ts
  middleware/       session · requireAuth · requireOnboarded · requireValidated · requireRole · requirePermission · originCheck
  modules/
    me/             routes.ts · service.ts   (onboarding, profile, document)
    uploads/
    catalog/
    teaching/
    qcm/            builder save, grading, attempts
    learning/
    opportunities/
    admin/          review queues, stats, playlist import
    super/          admins and permissions
  services/         storage.ts (R2) · mail.ts (Resend) · youtube.ts
  errors.ts         AppError + ErrorCode
```

### Rules

- **Routes validate, services decide.** Each `routes.ts` is a Hono sub-app: it validates input with `zValidator` using `@mhq/contracts` schemas and calls its service. Services hold the logic and all database access. No database queries in route files.
- Throw `AppError(code, status)` from services; one `app.onError` handler turns it into `{ statusCode, code, message }`.
- Contracts define separate QCM response schemas for authors (`QcmForAuthor`, with answers) and students (`QcmForStudent`, without). Services return the student schema unless the caller is the author or a reviewer.
- Env vars are validated with Zod at boot; the app refuses to start if any is missing.
- Drizzle schema lives in `src/db/schema/`. Generate the Better Auth tables with its CLI into `schema/auth.ts`, then migrate them like everything else. Workflow: change schema → `drizzle-kit generate` → commit the SQL migration → `db:migrate` runs as Railway's pre-deploy command. Never run `drizzle-kit push` against staging or production.
- Status changes (account, course, opportunity) happen in one service method each, inside a transaction, and record the reviewer.
- Logs: Hono `logger()` middleware to stdout (Railway logs).
- Dev: `tsx watch src/index.ts` on port 3001. Build with tsup.

### Environment variables

| App | Variables |
|---|---|
| api | `DATABASE_URL` · `BETTER_AUTH_SECRET` · `BETTER_AUTH_URL` (= `WEB_URL`) · `WEB_URL` · `S3_ENDPOINT` · `S3_BUCKET` · `S3_PUBLIC_BUCKET` · `S3_ACCESS_KEY_ID` · `S3_SECRET_ACCESS_KEY` · `YOUTUBE_API_KEY` · `RESEND_API_KEY` · `MAIL_FROM` · `SEED_SUPER_ADMIN_EMAIL` · `SEED_SUPER_ADMIN_PASSWORD` |
| web | `API_URL` (rewrite destination and server-side fetches) · `NEXT_PUBLIC_APP_URL` |

---

## 11. Testing

**API (Vitest).** Test services and routes with Hono's `app.request()`, no running server needed. At minimum: QCM grading, `requirePermission`, and every status transition (account, course, opportunity).

**Smoke tests (Playwright).** A handful of scripts click through the key flows in a real browser on every pull request, against a fresh seeded Postgres, so a broken flow is caught before merge. In test mode (`NODE_ENV=test`), the mail service keeps emails in memory and exposes `GET /api/test/emails/latest` so tests can open verification links. That route does not exist in any other mode.

1. Student signs up → verifies email → onboards with university, major, year and card → pending banner → admin with `review_accounts` validates → student sees validated status.
2. Student enrolls → marks an article lesson complete → takes a QCM → sees score and explanations → progress updates.
3. Teacher creates a course with an article lesson and a QCM → submits → admin with `review_courses` refuses with a comment → teacher fixes and resubmits → admin publishes → course appears in the catalogue.
4. Student submits an opportunity → it is not public yet → admin with `review_opportunities` publishes → it appears in the list.
5. Super admin creates an admin with only `review_opportunities` → that admin gets 403 on the accounts queue.

Use article and QCM lessons in tests; never depend on YouTube playback. CI also runs typecheck, lint and build for all workspaces.

---

## 12. Plan and work split

Contract-first: each feature starts with its schemas in `@mhq/contracts`, reviewed by both of you, before either side builds it. The GitHub backlog (milestones, issues, blocked-by links) is the detailed plan; issue #1 lists the build order.

| Milestone | Due | Delivers |
|---|---|---|
| Phase 1 · Demo | 2026-11-20 | One complete student journey on staging: monorepo + CI, web shell, schema + seed, auth (verification link logged), access control, onboarding (document optional), catalogue with categories and the year rule, playlist import, enrollment, lesson player + progress, QCM player + grading, account review queue, staging deploy and demo rehearsal |
| Phase 2 · Final | 2026-12-06 | R2 uploads (documents become required), transactional emails, teacher course and QCM builders, submit and course review, QCM bank, opportunities + moderation, landing page, super admin team, admin stats, API + smoke tests, production deploy |

If a milestone falls behind, apply the cut list right away.

**Cut in this order:** teacher preview page → drag-and-drop ordering (keep up/down buttons) → admin stats (plain counts) → course covers (default image) → QCM "Flag for review" and question grid (Previous / Next only).

---

## 13. Conventions (humans and AI agents)

- TypeScript strict everywhere; no `any`.
- `@mhq/contracts` is the source of truth. A PR that changes a schema must build both apps and is reviewed by both developers.
- One feature per branch, PR into `main`, conventional commits (`feat:`, `fix:`, `chore:`).
- Dates travel as ISO strings and are stored as `timestamptz`.
- Do not add features outside §1. Do not add a dependency without naming it in the PR description.
- Backend: no database queries in route files.
- Frontend: UI strings only in message files; layout only with logical (RTL-safe) utilities.
- Never send QCM correct answers or explanations in student-facing responses before submission.
- Never log passwords, session tokens, or signed URLs.

---

## 14. Decisions and open items

**Decided**
- Frontend: Next.js ([teammate]). Backend: Hono on Node.js ([you]).
- Auth: Better Auth with database sessions, required email verification, and two-step sign-up (account, then onboarding).
- Next.js proxies `/api/*` to the API: same-origin cookies, no CORS.
- All uploads go straight to R2 with presigned URLs and are checked by the API.
- Free-only launch; payments are the first fast follow, then books (sold by admins, bought by students and teachers).
- Paid lessons will use unlisted YouTube; leak risk accepted, video IDs only sent to enrolled users.
- Pending students can follow all courses and take QCMs (all free at launch); validation gates submitting opportunities and, later, buying.
- Opportunities need admin approval before they go live.
- QCMs are lessons inside courses, reviewed with the course; all-or-nothing scoring for multiple-answer questions; unlimited attempts; no timer.
- Super admin (seeded) creates admins and grants `review_accounts`, `review_courses`, `review_opportunities`.
- French + Arabic at launch.
- Shared Zod contracts package; no separate API client generator.
- Hosting: Vercel (web), Railway (API + Postgres), EU regions.
- Edits to published courses go live without re-review.
- API tests with Vitest; smoke tests on five flows.

- Courses are theoretical or practical; practical courses are gated by the student's declared academic year (`YEAR_REQUIRED`); the declared year is enough, validation is not required (2026-11-11).
- QCM bank lists every QCM of published courses; opening one enrolls in the parent course (2026-11-11).
- Two milestones: demo on staging 2026-11-20, final on production 2026-12-06 (2026-11-11).

**Defaults accepted by the owner (2026-11-11), replace when the real answer arrives**
- Domain name: none yet. Verification links are logged by the API in development and staging (never production) until a domain and Resend are set up.
- Seed lists (fields, universities, majors): placeholder lists until the team provides the real ones.
- YouTube API key and Resend account: owned by the backend owner ([you]); provisioning is an owner task.
- Multiple-answer QCMs: all-or-nothing scoring.
- Professional serial number: not checked against a registry; the reviewing admin verifies it manually.
- Moving up a year: students cannot change their academic year in the MVP.
- Arabic font: Noto Sans Arabic until the designer picks one.

**Open**
- None.
