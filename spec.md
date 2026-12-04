# Medecine HQ Algeria — MVP Technical Spec

> Milestones: Phase 1 · Demo on staging (2026-11-20) · Phase 2 · Final on production (2026-12-06) · Product context: MVP PRD
> Owners: Backend — [you] · Frontend — [teammate]
> Status: v3 (2026-11-11): validated-only learning, paid courses unlocked by an admin, uploaded video and link lessons (issue #65). Where the PRD disagrees, this spec wins.

This spec is the source of truth for the MVP. It is written for both developers and AI coding agents (Claude Code). Anything not listed in §1 is out of scope: do not build it.

---

## 1. Scope

### In (launch, 2026-12-06)

- **Visitors** (not signed in) see only the landing page: what the platform offers, and sign-up / sign-in.
- **Accounts:** sign-up with email verification, then an onboarding step. Students give their university, major and academic year and upload their enrollment card; teachers give their specialty and a diploma or professional serial number. An admin validates each account. Onboarded users can browse; **only validated users can learn** (§4).
- **Courses** are theoretical or practical, free or paid (§7). Practical courses are year-restricted and paid. Imported YouTube courses are free.
- **Paid courses:** no online payment. The student pays outside the platform and an admin unlocks the course for them (§7).
- **Learners (validated students and teachers):** browse courses, enroll, follow lessons, take QCMs with score and explanations, track progress, "Continue learning".
- **Profile:** students see their courses with progress and their opportunity posts; teachers also see the courses they authored.
- **QCM bank:** every QCM lesson of a published course is also listed on its own page and can be started directly (§7).
- **Teachers:** build courses (chapters → lessons: uploaded video, slides, file, article, external link, QCM; never YouTube), submit for review, read the admin's comment, resubmit.
- **Opportunities:** validated students and teachers submit a title, description and label. An admin approves each post before it goes live. Signed-in users browse published posts.
- **Admins:** dashboard with the user list and the review queues (accounts, courses with QCMs, opportunities), each within the permissions the super admin granted. Import YouTube playlists as free courses, unlock paid courses, suspend users.
- **Super admin:** creates admins and grants each one any of three permissions: review accounts, review courses and QCMs, review opportunities.
- **Languages:** French (default) and Arabic (RTL).

### Out (fast follow, in this order)

1. Online payments (CIB/Edahabia), purchase history, teacher earnings and payouts
2. Video streaming with adaptive quality (Cloudflare Stream) instead of plain R2 files
3. Books: admins add books for sale; students and teachers buy them
4. Live sessions, timed exam mode for QCMs, images in QCM questions
5. Mini chatbot that suggests videos and courses
6. Student Q&A, reviews, certificates, English UI, native apps, courses authored by admins

**No online payment at launch.** `price_dzd` is shown on paid courses and set by the teacher. Paid access is an admin grant recorded after an offline payment (§7).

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
Browser ──► R2   presigned PUT (uploads) · signed GET (documents, videos, slides, files)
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
4. While `pending` or `refused`, the user can browse the catalogue, the QCM bank and opportunities, but cannot open any lesson.
5. An admin validates or refuses with a comment. A refused user uploads a new document → back to `pending`. A validated user can learn.

`status` values: `incomplete` → `pending` → `validated` or `refused`. Any account can be set to `suspended` (cannot use the app).

### Admin permissions

| Permission | Lets the admin |
|---|---|
| `review_accounts` | validate, refuse, suspend and unsuspend students and teachers; grant and revoke access to paid courses |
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
| Landing page | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Browse catalogue, course pages, teacher profiles, QCM bank, published opportunities | — | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Enroll, follow lessons, take QCMs | — | — | ✓ | — | ✓ | ✓ (any course) | ✓ (any course) |
| Submit an opportunity | — | — | ✓ | — | ✓ | — | — |
| Draft courses and QCMs | — | — | — | ✓ | ✓ | — | — |
| Submit a course for review | — | — | — | — | ✓ | — | — |
| Review queues, unlock paid courses | — | — | — | — | — | per permission | all |
| Manage admins | — | — | — | — | — | — | ✓ |

`incomplete` accounts can only reach onboarding and their account page.

"Enroll, follow lessons, take QCMs" is further limited by two rules (§7), checked in this order after the status check:
1. **Year rule** (students): a practical course needs `student.academic_year ≥ course.academic_year`, otherwise `YEAR_REQUIRED`. Teachers have no academic year and bypass it.
2. **Paid rule** (students and teachers): a course with `price_dzd > 0` needs an access grant, otherwise `PAYMENT_REQUIRED`. The author of the course bypasses it for their own course.

Admins and the super admin bypass both rules. A learner who is not validated gets `ACCOUNT_PENDING` (pending) or `ACCOUNT_REFUSED` (refused).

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
                   · price_dzd int default 0 (CHECK ≥ 0; CHECK > 0 when practical; 0 when source is youtube_playlist)
                   · published_at? · created_at · updated_at
course_access_grants pk(user_id→user, course_id→courses) · granted_by→user · note? · created_at
course_reviews     id · course_id→courses · decision(published|refused|unpublished) · comment?
                   · reviewed_by→user · created_at
modules            id · course_id→courses · title · description? · position   (shown as "chapters" in the UI)
lessons            id · module_id→modules · title · description?
                   · type(youtube|video|slides|article|file|link|qcm) · position
                   · youtube_video_id? (imported courses only) · file_key? (video, slides, file)
                   · external_url? (link: http or https only) · duration_sec? · article_body? (markdown) · created_at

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
- `opportunity_labels`: freelance, internship, seminar, job, other
- super admin from `SEED_SUPER_ADMIN_EMAIL` / `SEED_SUPER_ADMIN_PASSWORD`, created through Better Auth's server API, then set to `super_admin`, `validated`, email verified
- system teacher "Medecine HQ Algeria" (`validated`), the author of every imported playlist course

---

## 6. API

**Conventions**
- All paths below are relative to `/api`.
- REST + JSON, camelCase. Every request and response body has a schema in `@mhq/contracts`.
- Errors: `{ statusCode, code, message, details? }`. `code` comes from the `ErrorCode` enum in contracts (e.g. `ACCOUNT_PENDING`, `ONBOARDING_REQUIRED`, `NOT_ENROLLED`, `INVALID_STATE`, `ALREADY_IMPORTED`, `MISSING_PERMISSION`, `INVALID_UPLOAD`, `YEAR_REQUIRED`, `PAYMENT_REQUIRED`). Full list: `VALIDATION`, `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, plus the codes above.
- Lists: `?page=1&pageSize=20` → `{ items, total, page, pageSize }`.

### Auth, onboarding and profile

| Method | Path | Access | Notes |
|---|---|---|---|
| — | `/auth/*` | Better Auth | sign-up, sign-in, sign-out, session, email verification, password reset; the web app calls these through the Better Auth client |
| GET | `/universities` · `/majors` | public | for onboarding selects |
| POST | `/uploads` | auth | `{ purpose: document \| lesson_video \| lesson_file \| cover, contentType, size }` → presigned PUT URL + key (§8) |
| POST | `/me/onboarding` | `incomplete` user | student: `universityId, majorId, academicYear (1–7), documentKey` · teacher: `specialty` + `diplomaKey` or `professionalNumber` → `pending`. In Phase 1 (before uploads ship) `documentKey` / `diplomaKey` are optional; they become required with uploads (Phase 2) |
| GET | `/me` | auth | user, role, status, permissions[], profile, latest review comment |
| PATCH | `/me` | auth | name, locale. Never `academicYear` (students cannot change their year in the MVP; it would bypass the year rule) |
| POST | `/me/document` | `refused` user | new `documentKey` (or `professionalNumber`) → `pending` |

### Catalogue (onboarded users; `/fields` stays public)

| Method | Path | Notes |
|---|---|---|
| GET | `/fields` | public (reference list) |
| GET | `/courses` | filters: `category`, `fieldId`, `format`, `academicYear`, `authorId`, `paid` (true/false), `q`; `sort=newest`; published only; each card has `priceDzd` |
| GET | `/courses/:slug` | detail + curriculum (lesson titles and types only; never video IDs, files, links or QCM content), `category`, required year, `priceDzd`, plus `canAccess` and `lockedReason` (`ACCOUNT_PENDING`, `ACCOUNT_REFUSED`, `YEAR_REQUIRED`, `PAYMENT_REQUIRED`) for the viewer |
| GET | `/teachers/:id` | teacher profile + published courses |
| GET | `/qcms` | QCM bank: QCM lessons of published courses with lesson id, title, question count and course `{ slug, title, category, academicYear, priceDzd, field }`; filters `fieldId`, `category`, `academicYear`, `q`; never questions or options |

These routes require `requireOnboarded` (any status except `incomplete`); a visitor gets 401 `UNAUTHENTICATED`.

### Learning (validated student or teacher, or admin)

| Method | Path | Notes |
|---|---|---|
| POST | `/courses/:id/enroll` | idempotent; applies `assertCourseAccess` (status, year rule, paid rule) |
| GET | `/me/enrollments` | courses + progress % |
| GET | `/me/continue` | last lesson to resume, or null |
| GET | `/lessons/:id` | enrolled only, access re-checked. YouTube video ID, signed video or file URL, external URL or article body, plus saved `positionSec`. For QCM lessons: questions and options **without** `isCorrect` or explanations, plus the best previous score |
| PUT | `/lessons/:id/progress` | `{ positionSec?, completed? }` (not used for QCM lessons) |
| POST | `/lessons/:id/qcm/attempts` | `{ answers }` → graded result: score, total, correct option IDs and explanation per question |
| GET | `/lessons/:id/qcm/attempts` | own previous attempts (score, total, date) |

### Teacher

| Method | Path | Notes |
|---|---|---|
| GET | `/teacher/courses` | own courses, all statuses, latest review comment |
| POST | `/teacher/courses` | create draft: title, description, field, format, category, `academicYear` (required when practical), `priceDzd` (≥ 0; > 0 when practical), optional cover |
| GET / PATCH / DELETE | `/teacher/courses/:id` | edit blocked while `pending_review`; delete only drafts |
| POST | `/teacher/courses/:id/modules` | chapter: `title`, optional `description` |
| PATCH / DELETE | `/teacher/modules/:id` | |
| POST | `/teacher/modules/:id/lessons` | types `video`, `slides`, `file`, `article`, `link`, `qcm` (never `youtube`: 400 `VALIDATION`); optional `description` |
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
| POST | `/admin/courses/import-playlist` | `review_courses` | `{ playlistUrl, fieldId, academicYear? }` → free theoretical course |
| GET | `/admin/accounts/:id/grants` | `review_accounts` | paid courses this user can open |
| POST | `/admin/accounts/:id/grants` | `review_accounts` | `{ courseId, note? }`; course must be paid; idempotent |
| DELETE | `/admin/accounts/:id/grants/:courseId` | `review_accounts` | revoke |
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
| GET | `/opportunity-labels` | public | reference list |
| GET | `/opportunities` | onboarded | `published` only; filter: `labelId`; newest first |
| GET | `/me/opportunities` | auth | own posts, all statuses, with review comment |
| POST | `/opportunities` | validated student or teacher | `{ title, description, labelId }` → `pending` |
| PATCH | `/opportunities/:id` | author | only while `pending` or `refused`; saving a refused post sets it back to `pending` |
| DELETE | `/opportunities/:id` | author | |

---

## 7. Business rules

### Course categories and the year rule

- Every course is `theoretical` or `practical`. A practical course must name an `academic_year` (1–7); the database enforces it with a CHECK constraint and the contracts schema with a refine.
- Learning needs a `validated` student or teacher (§4); admins always pass.
- Theoretical courses have no year restriction.
- A practical course is open only to students whose `student_profiles.academic_year ≥ courses.academic_year`; otherwise the API answers 403 `YEAR_REQUIRED`. Teachers and admins bypass the rule.
- One `assertCourseAccess(user, course)` check (status → year rule → paid rule) is reused by enrollment, lesson content, progress and QCM attempt routes.
- Students cannot change their academic year in the MVP (no self-edit, no admin edit).
- Imported playlist courses are `theoretical`.

### Paid courses (no online payment)

- A course is paid when `price_dzd > 0`. The teacher sets the price in the course builder. Practical courses must be paid; imported YouTube courses are always free (`price_dzd = 0`). Theoretical teacher courses can be free or paid.
- The catalogue and course page show the price and a "Paid" badge. Paid content is never returned without access.
- The student pays outside the platform (cash, transfer). An admin with `review_accounts` then grants access: a `course_access_grants` row (user, course, granting admin, optional note such as a receipt number).
- Without a grant, enroll, lesson content, progress and QCM attempts answer 403 `PAYMENT_REQUIRED`; the course page shows "Contact the admin to unlock". The course author and admins bypass the rule.
- Revoking a grant blocks further access; enrollment and progress rows are kept.
- If a teacher changes a course from free to paid, learners already enrolled without a grant lose access until granted (MVP; no grandfathering).

### QCM bank

- Every QCM lesson of a published course is listed in the bank (`GET /qcms`, page `/qcm`). The list never contains questions or options.
- Opening a bank QCM (`/qcm/[id]`) enrolls the student in the parent course first (web calls `POST /courses/:id/enroll`), then renders the QCM player; the API does not auto-enroll. Access rules (enrollment + year rule) are unchanged, so attempts count for the parent course's progress.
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

- Submit requires a validated teacher, at least one lesson, at least one question in every QCM lesson, and a file for every video, slides and file lesson.
- Teachers never create `youtube` lessons; YouTube content only enters through the admin playlist import.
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
- Only `published` posts appear in the list (signed-in users). Authors see their own posts in every status, with the admin's comment.
- Authors can delete their own posts in any status.

### Playlist import

1. An admin with `review_courses` pastes a playlist URL and picks a field (and optionally an academic year).
2. The API reads the `list=` id, calls `playlistItems.list` (50 per page, all pages), then `videos.list` (`contentDetails`) for durations.
3. Private and deleted videos are skipped.
4. The API creates one course (`category: theoretical`, `format: video`, `source: youtube_playlist`, `status: published`, `price_dzd: 0`, always free), one module, and one `youtube` lesson per video in playlist order.
5. Importing the same playlist again returns `ALREADY_IMPORTED`.

### Progress

- **YouTube and uploaded video lessons:** the web player sends `{ positionSec }` every 15 s while playing and on pause. On the ended event it sends `{ completed: true }`. The API also marks the lesson complete when `positionSec ≥ 0.9 × durationSec` (when `duration_sec` is known; for uploaded videos the builder reads it from the file's metadata and saves it with the lesson).
- **Slides, article, file, link:** a "Mark as complete" button sends `{ completed: true }`.
- **QCM:** complete on first submitted attempt.
- Course progress = completed lessons ÷ total lessons (computed, never stored).
- Every progress write and QCM attempt updates `enrollments.last_lesson_id` and `last_accessed_at`. "Continue learning" opens that lesson, or the first unfinished one.
- The video player resumes at the saved `positionSec`.

### Video IDs and files

`youtube_video_id`, file URLs and `external_url` never appear in catalogue or course-detail responses. Only `GET /lessons/:id` returns them, and only to enrolled users who pass `assertCourseAccess`, the author and admins. Uploaded videos and files are served by signed GET URLs that expire after 5 minutes (the player asks for a fresh one when it expires). Unlisted YouTube links and downloaded files can still be shared once a learner has them; that risk is accepted for the MVP.

External links must be `http` or `https`; the web opens them in a new tab with `rel="noopener noreferrer"`.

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
| `lesson_video` | `courses/<courseId>/` | the course author | **mp4 (H.264) only** · ≤ 500 MB | learners who pass `assertCourseAccess`, author, admins with `review_courses` · signed GET (5 min) |
| `lesson_file` (slides) | `courses/<courseId>/` | the course author | **PDF only** · ≤ 50 MB | same as video |
| `lesson_file` (file) | `courses/<courseId>/` | the course author | pdf/pptx/docx/jpg/png · ≤ 50 MB | same as video |
| `cover` | `covers/` | the course author | jpg/png/webp · ≤ 2 MB | public |

Slides display in the browser's PDF viewer (iframe on the signed URL). Images (jpg/png) display inline. Other files are downloads. Uploaded videos play in an HTML5 `<video>` element on the signed URL; R2 serves range requests, so seeking works. One PUT handles files up to 5 GB, so no multipart upload is needed at 500 MB.

**Storage choice:** Cloudflare R2 for every file, videos included: S3 API, no egress fees, already behind the `Storage` interface (`services/storage.ts`). Videos play at the uploaded quality only; Cloudflare Stream (adaptive quality) is a fast follow (§1 Out).

---

## 9. Frontend (`apps/web`, Next.js) — owner: [teammate]

### Routes (under `app/[locale]/`, locales `fr` and `ar`)

| Area | Routes |
|---|---|
| Public | `/` (landing: what the platform offers, sign-up and sign-in; no course or opportunity data) · `/login` · `/register` · `/verify-email` · `/forgot-password` · `/reset-password` |
| Signed in (onboarded) | `/courses` (Theoretical / Practical tabs, "Year N+", "Paid · N DZD" and "Free" badges) · `/courses/[slug]` (enroll button, or the locked reason: pending validation, year, "Contact the admin to unlock") · `/teachers/[id]` · `/qcm` · `/qcm/[id]` · `/qcm/lesson/[lessonId]` · `/opportunities` |
| Onboarding | `/onboarding` (role-specific form + document upload) |
| Learner (validated student or teacher) | `/learn` (Continue learning + my courses) · `/learn/[courseSlug]/[lessonId]` (player: YouTube, uploaded video, slides, image or file, article, external link; QCM lessons render the QCM player and results) · `/opportunities/new` · `/me/opportunities` |
| Profile (every onboarded user) | `/account`: status, review comment, re-upload, language; students: my courses with progress and my opportunity posts; teachers: courses I authored (with status), courses I follow (with progress) and my opportunity posts |
| Teacher | `/teach` · `/teach/courses/new` · `/teach/courses/[id]` (details incl. price + chapter builder) · `/teach/courses/[id]/lessons/[lessonId]/qcm` (QCM builder) · `/teach/courses/[id]/preview` |
| Admin | `/admin` (dashboard: queue counts) · `/admin/accounts` (user list, filters role and status) · `/admin/accounts/[id]` (review + paid course grants) · `/admin/courses` · `/admin/courses/[id]` · `/admin/import` · `/admin/opportunities` · `/admin/opportunities/[id]` |
| Super admin | `/admin/team` (admins and their permissions) |

### Data and auth

- **The landing page** is a static Server Component, so it renders for search engines. Catalogue, course detail, teacher profile and opportunities pages are Server Components that fetch from `API_URL` with the forwarded cookie; without a session they redirect to `/login`.
- **Signed-in and interactive screens** (player, builders, admin queues, forms) are client components using TanStack Query against `/api/*`. All query keys live in one `queryKeys` object; a thin `api` fetch wrapper maps API errors to `ErrorCode`.
- **Auth:** the Better Auth React client handles sign-up, sign-in, sign-out, email verification and password reset. Protected layouts (every route except the public ones, including `/onboarding`, `/learn`, `/teach`, `/admin`) call `GET /api/me` on the server with the forwarded cookie and redirect by status, role and permissions. `middleware.ts` only does a quick redirect to `/login` when no session cookie exists.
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
- **Uploaded video player:** an HTML5 `<video>` in a `<VideoLesson>` client component with the same resume and progress behaviour; it refetches the lesson for a fresh signed URL when playback fails after expiry.
- **Navigation:** visitors see only the landing page links (sign up, sign in).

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
2. Validated student enrolls in a free course → marks an article lesson complete → takes a QCM → sees score and explanations → progress updates. A pending student sees the course page but cannot enroll.
3. Paid course: a validated student sees "Contact the admin to unlock" → admin with `review_accounts` grants access → the student enrolls and opens a lesson.
4. Teacher creates a course with an article lesson and a QCM → submits → admin with `review_courses` refuses with a comment → teacher fixes and resubmits → admin publishes → course appears in the catalogue.
5. Student submits an opportunity → it is not listed yet → admin with `review_opportunities` publishes → it appears in the list.
6. Super admin creates an admin with only `review_opportunities` → that admin gets 403 on the accounts queue.

Use article and QCM lessons in tests; never depend on YouTube playback. CI also runs typecheck, lint and build for all workspaces.

---

## 12. Plan and work split

Contract-first: each feature starts with its schemas in `@mhq/contracts`, reviewed by both of you, before either side builds it. The GitHub backlog (milestones, issues, blocked-by links) is the detailed plan; issue #1 lists the build order.

| Milestone | Due | Delivers |
|---|---|---|
| Phase 1 · Demo | 2026-11-20 | One complete student journey on staging: monorepo + CI, web shell, schema + seed, auth (verification link logged), access control (validated-only learning), onboarding (document optional), account review queue, catalogue with categories and the year rule, playlist import, enrollment, lesson player + progress, QCM player + grading, staging deploy and demo rehearsal |
| Phase 2 · Final | 2026-12-06 | R2 uploads incl. video (documents become required), transactional emails, teacher course and QCM builders (video, file, link lessons, price), submit and course review, paid courses with admin grants, QCM bank, opportunities + moderation, landing page, profile pages, super admin team, admin stats, API + smoke tests, production deploy |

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
- No online payment at launch: paid courses are unlocked per student by an admin after an offline payment; online payments are the first fast follow, then books (sold by admins, bought by students and teachers) (v3, 2026-11-11).
- Only validated students and teachers can learn; pending and refused users browse only; visitors see only the landing page (v3, 2026-11-11).
- Validated teachers can enroll in and follow courses; they bypass the year rule (no academic year) (v3, 2026-11-11).
- Practical courses are year-restricted and paid; imported YouTube courses are free; teachers cannot add YouTube lessons (v3, 2026-11-11).
- Teacher lessons: uploaded video (mp4 ≤ 500 MB), slides, file (pdf/pptx/docx/jpg/png), article, external link, QCM; all files in R2; Cloudflare Stream later (v3, 2026-11-11).
- Opportunity labels: freelance, internship, seminar, job, other (v3, 2026-11-11).
- Uploaded files and unlisted YouTube links can leak once a learner has them; accepted, URLs only sent to learners with access.
- Opportunities need admin approval before they go live.
- QCMs are lessons inside courses, reviewed with the course; all-or-nothing scoring for multiple-answer questions; unlimited attempts; no timer.
- Super admin (seeded) creates admins and grants `review_accounts`, `review_courses`, `review_opportunities`.
- French + Arabic at launch.
- Shared Zod contracts package; no separate API client generator.
- Hosting: Vercel (web), Railway (API + Postgres), EU regions.
- Edits to published courses go live without re-review.
- API tests with Vitest; smoke tests on six flows.

- Courses are theoretical or practical; practical courses are gated by the student's declared academic year (`YEAR_REQUIRED`) (2026-11-11).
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

**Defaults taken in v3 (2026-11-11), replace when the owner decides otherwise**
- Granting paid access uses the `review_accounts` permission (no fourth permission).
- Pending and refused users can browse the catalogue, QCM bank and opportunities.
- Admins do not author courses other than playlist imports.
- Volunteering and conference posts use the "other" label.

**Open**
- None.
