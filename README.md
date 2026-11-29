# DEVORA — AI-Powered Career Development & Project-Building Platform

> **Tagline:** *"Discover your path. Build your skills. Prove your potential."*  
> **Core Philosophy:** *"Don't just learn skills. Build projects that prove them."*

---

## 1. Problem Statement
Technology students frequently learn programming languages and frameworks in isolation without knowing which skills matter for their target role, what they are missing, or how to demonstrate competence to recruiters. Scattered tutorials create false confidence without structured milestones or portfolio-ready proof.

## 2. Our Solution
**DEVORA** is a full-stack career development and project-building platform that transforms career ambitions into structured learning journeys and practical project execution. It connects a student's academic profile, skill assessment results, target career, AI skill-gap analysis, live web-grounded market research, personalised roadmap, guided project workspaces, and portfolio showcase into one end-to-end flow.

## 3. What Makes Devora Different — Career-to-Project Intelligence
Instead of stopping at generic career descriptions or static roadmaps, Devora connects every gap directly to an actionable build:
1. **Student Profile & Benchmarking** — Combines degree, weekly available hours, self-reported skills, and a 7-domain technical quiz.
2. **AI Career Intelligence & Live Market Grounding** — Pinpoints missing skills with priority levels (`High`, `Medium`, `Low`), rationale, and recommended learning order, paired with live Google Search-grounded industry briefs and verified web citations.
3. **Personalised Roadmap** — Generates multi-phase weekly tasks, milestones, and resources tailored to the student's schedule.
4. **Signature "Build This" Workspaces** — Every recommended project converts into a personal workspace checklist (`(completed tasks / total tasks) × 100`) alongside real-time synced engineering build notes, feeding directly into the student's **Portfolio Showcase**.

## 4. Key Features
- **Landing Page & Career Explorer**: 10 seeded tech career tracks with required skills, technologies, responsibilities, beginner project examples, and live market search grounding.
- **Google Authentication & Session Security**: Google Sign-In via Firebase Authentication (`signInWithPopup`) with in-memory ID tokens verified on the server via `firebase-admin`.
- **Light & Dark Themes**: Accessible light and dark UI modes persisted via `localStorage` and synchronized to Firestore workspace preferences.
- **Student Onboarding**: Captures degree, branch, academic year, skills, interests, experience level, weekly hours, and target timeline.
- **Multi-Domain Skill Assessment**: 14 multiple-choice questions across Programming, DSA, Web Development, Database Management, Mathematics, AI/ML, and Cybersecurity—clearly distinguishing quiz scores from self-reported skills.
- **AI Career Intelligence & Personalised Roadmaps**: Powered by Gemini AI (`gemini-4-hydrogen`) on the backend with strict JSON schema validation and a clearly labeled deterministic rule-based fallback engine.
- **Live Google Search Grounding**: Queries real-time web sources (`googleSearch`) for role hiring expectations, frameworks, and project benchmarks with clickable source citations and Firestore bookmarking.
- **Project Discovery & "Build This" Workspace**: Category & difficulty filters, recommendation explanations, duplicate-build protection, persistent task checklists, and real-time Firestore engineering build notes.
- **Student Dashboard, Portfolio & Progress Analytics**: Answers *"Where am I now?"*, *"Where do I want to go?"*, and *"What should I do next?"* alongside Recharts visualizations.

## 5. Technology Stack
- **Frontend**: React 18, Vite, TypeScript, Tailwind CSS, React Router, Axios, Lucide React, Recharts.
- **Backend**: Node.js, Express.js, Firebase Admin SDK (`firebase-admin` token verification).
- **Relational Database**: Cloud SQL (PostgreSQL) via Drizzle ORM (`drizzle-orm`, `pg`, `drizzle-kit`).
- **Real-Time Document Store & Auth**: Firebase Authentication (Google Sign-In) & Cloud Firestore with schema-validated security rules (`firestore.rules`).
- **AI & Grounding**: Google `@google/genai` SDK (`gemini-4-hydrogen`) executed strictly server-side for structured JSON generation and Google Search Grounding.

## 6. Architecture Overview
```
src/
  pages/              React SPA routes (Landing, Login/Register, Onboarding, Explorer, Assessment, AI Analysis, Roadmap, Projects, Workspace, Portfolio, Analytics)
  components/         UI shell, ErrorBoundary, ThemeToggle, CareerMarketSearchPanel, FirestoreBuildNotesPanel
  context/            AuthContext (Firebase Auth + Cloud SQL session), ThemeContext, ToastContext
  lib/                Client Firebase SDK setup (firebase.ts) & server Firebase Admin SDK (firebase-admin.ts)
  services/           Axios API client (in-memory Bearer token) & Firestore service (firestoreService.ts)
  db/                 Drizzle ORM PostgreSQL schema (14 tables), lazy pg.Pool, user provisioning & idempotent catalog seeder
  middleware/         Server-side Firebase ID token verification (requireAuth)
  utils/              Pure career scoring, validation, theme, grounding sanitization & rule-based fallback logic + node:test suites
server.ts             Express server + Vite middleware (port 3000) + /api/health
server/
  services/           Server-side Gemini AI & Google Search Grounding service + schema validation
  routes/             Modular REST APIs (/api/auth, /api/student, /api/careers, /api/assessments, /api/ai, /api/roadmaps, /api/projects, /api/portfolio, /api/dashboard, /api/analytics)
  utils/              Drizzle-to-API response mappers
firebase-blueprint.json & firestore.rules
                      Firestore data schema blueprint, ESLint-verified security rules, and rule test suite
```

## 7. Database & Security Architecture
- **Cloud SQL (PostgreSQL)**: Stores core relational records (`users`, `student_profiles`, `careers`, `assessments`, `assessment_questions`, `skill_assessments`, `assessment_answers`, `career_analyses`, `roadmaps`, `roadmap_tasks`, `projects`, `student_projects`, `project_tasks`, `portfolio_projects`). Catalog tables (`careers`, `assessments`, `assessment_questions`, `projects`) seed lazily and idempotently on demand.
- **Cloud Firestore**: Stores user-owned workspace preferences (`/users/{userId}/preferences/workspace`), isolated private profile metadata (`/users/{userId}/private/profile`), saved Google Search market insights (`/users/{userId}/marketInsights/{insightId}`), and engineering build notes (`/users/{userId}/buildNotes/{noteId}`). All reads/writes require verified-email ownership and strict field validation in `firestore.rules`.

## 8. Environment Variables
Configured in `.env` / platform Secrets (see `.env.example`):
- `GEMINI_API_KEY`: Server-side Gemini API key used for AI Career Intelligence, Roadmaps, and live Google Search Grounding. (If omitted or rate-limited, Career Intelligence and Roadmaps switch to Devora's clearly labeled deterministic rule-based fallback engine.)
- `APP_URL`: Public application URL.
- `SQL_HOST`, `SQL_DB_NAME`, `SQL_USER`, `SQL_PASSWORD`: Cloud SQL PostgreSQL runtime credentials.
- `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD`: Cloud SQL admin credentials for Drizzle schema migrations (`npx drizzle-kit push`).

## 9. Installation, Testing & Running Instructions
```bash
# 1. Install dependencies
npm install

# 2. Push Cloud SQL Drizzle schema (when credentials are configured)
npx drizzle-kit push --config=src/db/drizzle.config.ts

# 3. Lint Firestore security rules & run unit/security tests
npx eslint firestore.rules
npx --yes tsx --test src/utils/careerLogic.test.ts src/utils/grounding.test.ts src/utils/theme.test.ts firestore.rules.test.ts

# 4. Type-check the codebase
npm run lint

# 5. Start full-stack development server (Express + Vite on port 3000)
npm run dev

# 6. Production build & start
npm run build
npm start
```

## 10. AI & Search Grounding Explanation
- All `@google/genai` calls run exclusively on the backend (`server/services/aiService.ts`) using `gemini-4-hydrogen`.
- **Structured Analysis & Roadmaps**: Enforce `responseMimeType: "application/json"` with `responseSchema` and validate output via `validateAnalysisPayload` / `validateRoadmapPayload`. If `GEMINI_API_KEY` is unavailable or returns an error, Devora falls back to `buildRuleBasedAnalysis` / `buildRuleBasedRoadmap` and explicitly labels the source in the UI.
- **Live Market Search (`POST /api/ai/market-search`)**: Uses `{ googleSearch: {} }` tool grounding, extracts verified `http:`/`https:` citations from `groundingChunks`, and surfaces clickable source links alongside optional Firestore bookmarking.

## 11. Authentication & Sign-In
Devora uses **Google Sign-In** via Firebase Authentication (`/login` and `/register`). New Google accounts automatically provision a linked PostgreSQL student record and proceed into `/onboarding`.

## 12. Future Improvements
- GitHub OAuth repository import for automatic README and commit verification inside Portfolio Showcase.
- Adaptive difficulty assessment banks with timed challenge modes.
- Mentor/peer review rubrics attached to completed Build Workspace submissions.

## 13. Video
https://drive.google.com/file/d/1ZQ8lNQ8zvnddDYccJnarIfeWym9ucOw8/view?usp=drive_link
