# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Internal only: Structures Online's own people. Four roles sign in to the same app and land on their own dashboard:
- **Trainees** learning AISC steel detailing (courses, lessons, road map, planner, quizzes, tasks).
- **Employees** doing ongoing training and assessments.
- **Trainers** who manage trainees in their assigned departments/branches, review tasks and answer queries.
- **Admins** who manage curriculum, quizzes, users (User Import), trainer branches and reports.

There are no outside learners. Accounts are created by admins (e.g. User Import); people do not self-register.

## Product Purpose
steel.study is Structures Online's in-house learning management system for structural steel design and detailing (AISC, Tekla, shop editing). It runs training from first lesson to assessment: curriculum, planners, quizzes with pass marks, progress and training reports, and trainer feedback.

## Operating Context
Used at work on desktop browsers, daily, by staff who know the company. Sign-in is by username and password. Learners take timed quizzes inside open/close windows set in Indian Standard Time.

## Capabilities and Constraints
- React (Vite) frontend with a Tailwind-style `ui:` utility layer and theme tokens (`src/styles/theme.css`); light and dark themes.
- Django REST backend; login via `login` in `src/api/apiservice.js`.
- The login page is sign-in only: registration is removed from it (decision, 2026-12-24).

## Brand Commitments
- Two names appear together: **Structures Online** (the company; "Structural Steel Design & Detailing") and **steel.study** (the LMS). Logos: `src/assets/logo3.png` / `logo4.png` (Structures Online, light/dark) and `src/assets/sol_log1.png` / `sol_log2.png` (steel.study).
- Typography: Inter (pinned by an earlier redesign brief).

## Evidence on Hand
No testimonials, statistics or customer claims exist; do not invent any.

## Product Principles
1. Staff tool first: get people into their work fast; nothing on the way in needs selling.
2. One product: every screen, sign-in included, belongs to the same visual system.
3. The craft is steel detailing; the subject can show up in the details, never as decoration that slows the task.
