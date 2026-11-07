# Medecine HQ Algeria — MVP PRD

Nov 7, 2026 · @hcicen

## Overview

The MVP ships one loop well: validated students take free and paid courses and track progress, verified teachers publish courses after admin review, and everyone shares opportunities. Medecine HQ Algeria's existing YouTube playlists become the first free courses, so the catalogue is full on day one.

**Problem.** The resources, courses and support medical students need are spread across many places, with no single trusted home and no way to track progress.

**Bet.** If teachers can publish and earn in one place, and students can find, buy and finish courses there, students will return weekly. Every later section (Practice, Books, Exams) builds on that base.

## Users

Three roles at launch, each validated before full access. Professional trainers, universities and clinics join later.

| Role | Who | Validated by | Core job in the MVP |
| --- | --- | --- | --- |
| Student | Medical students | Student enrollment card, checked by an admin | Take free and paid courses, track progress, post opportunities |
| Teacher (Creator) | Teachers and health professionals | Diploma or professional serial number, checked by an admin | Publish courses (YouTube videos, slides, articles), see earnings |
| Admin | Platform team | Created by another admin | Validate accounts, review courses, import YouTube playlists, run the dashboard |

The Creator account is permission-based, so trainers can be added later without a second dashboard.

## Scope

The MVP is the course loop only. Sections outside it stay hidden in the UI, not shown as "coming soon".

**In**

- Landing page, sign-up and login with account validation (enrollment card, diploma or professional serial number)
- Course catalogue organized by field and content type, with filters
- Free courses built from Medecine HQ Algeria's YouTube playlists
- Teacher courses made of YouTube videos, slides, articles and files, free or paid
- Course player with progress tracking and "Continue learning"
- Paid courses in DZD via CIB and Edahabia
- Course review: admin accepts and publishes, or refuses with a comment
- Admin dashboard: account validation, course review, users, payments, payouts
- Opportunities board: title, description and a label (freelance, internship, seminar, etc.)

**Out (later)**

- Later: live sessions, QCMs, books, a mini chatbot that suggests videos and courses
- Further out: Practice, Professional Training, Simulation, Research, Services, institutional partners
- Not yet: student Q&A, Visa/Mastercard, course packages, reviews, certificates, native apps, Arabic and English interface

## Requirements

Everything below is must-have for launch. The should-have line at the end ships only if it doesn't delay the pilot.

### Student

| # | Requirement | Done when |
| --- | --- | --- |
| S1 | Sign up, pick Student role, set academic year, upload enrollment card | Account stays pending until an admin validates it; student is notified either way |
| S2 | Browse courses by field and content type; filter by year, teacher, free/paid | Filters combine; empty state offers to clear them |
| S3 | View course details: objectives, curriculum, teacher, what's included, price | Locked lessons visible; included content listed before purchase |
| S4 | Enrol in free courses; buy paid courses in DZD | Access granted only after the payment provider confirms |
| S5 | Follow lessons: YouTube video, slides, article | Videos resume where the student stopped; slides and articles open in the player |
| S6 | Track progress | Video lessons complete at 90% watched, slides and articles by "Mark complete"; course % updates |
| S7 | Continue learning | Top dashboard card opens the last unfinished lesson in one tap |
| S8 | See purchase history | Each order shows status, amount in DZD and a receipt |

### Teacher (Creator)

| # | Requirement | Done when |
| --- | --- | --- |
| T1 | Sign up with diploma or professional serial number | Can draft while pending; can't submit until an admin validates |
| T2 | Build a course: modules and lessons, each a YouTube link, slides, article or file | YouTube links preview in the editor; drafts autosave; lessons reorder by drag |
| T3 | Price a course (free or DZD amount) | Shows platform commission and net earning |
| T4 | Preview as a student, then submit for review | A refused course comes back with the admin's comment and can be resubmitted |
| T5 | See sales and earnings | Sales list, available balance, pending and paid payouts |

### Admin

| # | Requirement | Done when |
| --- | --- | --- |
| A1 | Validate students and teachers | Queue shows the card, diploma or serial number; accept, or refuse with a comment |
| A2 | Review submitted courses | Accept publishes the course; refuse sends the comment back to the teacher |
| A3 | Import YouTube playlists as free courses | Pasting a playlist link creates a course with one lesson per video, in playlist order |
| A4 | Create admin accounts | Only an admin can grant the admin role |
| A5 | Manage users and opportunities | Search, view, suspend accounts; remove an opportunity post |
| A6 | Monitor payments and pay creators | Every transaction with provider status; set commission %; record payouts |
| A7 | Dashboard | Pending validations, pending courses, sign-ups, sales and the success metrics below |

### Opportunities

| # | Requirement | Done when |
| --- | --- | --- |
| O1 | Post an opportunity | Title, description and one label (freelance, internship, seminar, etc.); admin manages the label list |
| O2 | Browse opportunities | Newest first; filter by label |
| O3 | Report a post | Reported posts land in the admin queue |

**Should-have if time allows:** buying single modules instead of a whole course, course reviews, auto-adding new videos from an imported playlist.

## Core flows

&#91;embedded content: MVP core loop · 3 roles, 1 approval gate\]

A refused course goes back to the teacher with the admin's comment. Two straight runs sit around this loop: sign-up (upload enrollment card or diploma, admin validates, dashboard) and playlist import (admin pastes a YouTube playlist link, it is published as a free course).

## Constraints

Payments and protecting paid videos are the two hardest parts; both need an answer before the rest is built.

| Area | Requirement |
| --- | --- |
| Payments | CIB and Edahabia via SATIM or a licensed aggregator (e.g. Chargily Pay, to validate). Prices in DZD. Never show success before the provider's confirmation. |
| Video | Lessons embed YouTube through its IFrame Player API, which reports watch time for progress. Free playlist videos stay public; paid lessons need a hosting decision (see Open questions). |
| Validation documents | Enrollment cards and diplomas stored privately, visible to admins only, never at public URLs. |
| Mobile | The full learning loop works on a phone: watch, read slides and articles, track progress. Desktop stays the design reference. |
| Language | French interface at launch, every string externalized so Arabic (RTL) and English follow without a rewrite. |
| Trust | Verified badge for validated teachers, author and last-updated date on each course, report button on courses and opportunities, educational-use disclaimer. |
| Privacy | Follow Algeria's personal data law (Law 18-07); collect only what sign-up, validation and payment need. |
| Design | Brief's design system: blue palette, Inter and Sora, progressive disclosure. Navigation shows only Home, Courses, Opportunities and My learning. |

## Success metrics

North star: weekly active learners, since the brief's goal is a platform students return to, not one they visit only to buy. Targets are set with the team before the pilot.

| Metric | Definition |
| --- | --- |
| Weekly active learners | Students who complete at least one lesson in a week |
| Activation | % of new students who start a lesson within 7 days of sign-up |
| Course completion | % of enrolled students who finish 80% or more of a course |
| Paid conversion | % of students who buy at least one course |
| Payment success | % of started checkouts confirmed by the provider |
| Review turnaround | Median time to validate an account and to review a course |

## Release plan

Launch as a closed pilot with one academic year, then open to all years.

1. Build the loop: sign-up with validation, admin dashboard, catalogue, player, progress, course builder, review, opportunities.
2. Import Medecine HQ Algeria's YouTube playlists as the first free courses.
3. Payments: integrate the gateway in sandbox, then test with small real transactions.
4. Closed pilot: one academic year, 3–5 validated teachers, invited students; free courses first, then paid.
5. Open launch: all academic years, once payment success and review turnaround hold steady.

## Open questions

- [ ] Paid videos: unlisted YouTube links can be shared freely. Keep paid lessons on YouTube, or host them privately?
- [ ] Validation wait: can students watch free courses while their enrollment card is pending?
- [ ] Opportunities: can anyone post, or only validated users? Live instantly, or after admin approval?
- [ ] Professional serial number: which registry is it checked against?
- [ ] Payment gateway: direct SATIM integration or a licensed aggregator? What commission does the platform take?
- [ ] Launch language: French only, or French and Arabic from day one?
- [ ] Refund policy: when can a student get a refund?
- [ ] Which academic year runs the pilot?
