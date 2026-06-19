# LearnHub LMS

## Overview

A Udemy-like Learning Management System built as a pnpm monorepo.

## Stack

- **Monorepo**: pnpm workspaces
- **Frontend**: React + Vite (port 8081, `artifacts/lms`)
- **Backend**: Express 5 + Mongoose (port 8080, `artifacts/api-server`)
- **Database**: MongoDB (secret: `MONGODB_URI`)
- **Auth**: Clerk (Google login, `VITE_CLERK_PUBLISHABLE_KEY`, `SESSION_SECRET`)
- **API client**: Orval-generated hooks in `lib/api-client-react/`
- **Language**: Dual (Indonesian default / English), i18n via `artifacts/lms/src/lib/i18n.tsx`

## User Roles

Three roles stored in MongoDB `User.role`:
- **student** (default) — browse and enroll in courses
- **instructor** — CRUD their own courses and lessons only
- **admin** — CRUD all data (courses, lessons, users)

Role enforcement is done at the backend via `lib/auth.ts` middleware (`loadDbUser`, `requireRole`).

## Key Features

- Course browsing with category / level / search filters
- Course enrollment, YouTube video playback
- Lesson progress tracking with timestamps (`lessonCompletionTimes`, `courseCompletedAt`)
- Instructor Panel (`/instructor`) — dashboard + course management for own courses
- Admin Panel (`/admin`) — full CRUD for all courses and users
- IDR currency formatting, teal + amber color palette

## Key Files

- `artifacts/api-server/src/lib/models.ts` — Mongoose models (User, Course, Lesson, Enrollment)
- `artifacts/api-server/src/lib/auth.ts` — role-based middleware
- `artifacts/api-server/src/routes/` — API routes
- `artifacts/lms/src/pages/instructor/` — instructor panel pages
- `artifacts/lms/src/pages/admin/` — admin panel pages
- `lib/api-client-react/src/generated/` — generated API hooks + schemas
