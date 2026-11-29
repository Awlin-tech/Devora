# DEVORA — AI-Powered Career Development & Project-Building Platform

> **Tagline:** *"Discover your path. Build your skills. Prove your potential."*  
> **Core Philosophy:** *"Don't just learn skills. Build projects that prove them."*

---

## 1. Problem Statement
Technology students frequently learn programming languages and frameworks in isolation without knowing which skills matter for their target role, what they are missing, or how to demonstrate competence to recruiters. Scattered tutorials create false confidence without structured milestones or portfolio-ready proof.

## 2. Our Solution
**DEVORA** is a full-stack career development and project-building platform that transforms career ambitions into structured learning journeys and practical project execution. It connects a student's academic profile, skill assessment results, target career, AI skill-gap analysis, personalised roadmap, guided project workspaces, and portfolio showcase into one end-to-end flow.

## 3. What Makes Devora Different — Career-to-Project Intelligence
Instead of stopping at generic career descriptions or static roadmaps, Devora connects every gap directly to an actionable build:
1. **Student Profile & Benchmarking** — Combines degree, weekly available hours, self-reported skills, and a 7-domain technical quiz.
2. **AI Career Intelligence** — Pinpoints missing skills with priority levels (`High`, `Medium`, `Low`), rationale, and recommended learning order.
3. **Personalised Roadmap** — Generates multi-phase weekly tasks, milestones, and resources tailored to the student's schedule.
4. **Signature "Build This" Workspaces** — Every recommended project converts into a personal workspace checklist (`(completed tasks / total tasks) × 100`) that persists in SQL and feeds directly into the student's **Portfolio Showcase**.

## 4. Key Features
- **Landing Page & Career Explorer**: 10 seeded tech career tracks with required skills, technologies, responsibilities, and beginner project examples.
- **Secure Authentication**: Student registration, login, logout, `bcrypt` password hashing, and JWT authentication via `HttpOnly` cookies + Bearer headers.
- **Student Onboarding**: Captures degree, branch, academic year, skills, interests, experience level, weekly hours, and target timeline.
- **Multi-Domain Skill Assessment**: 14 multiple-choice questions across Programming, DSA, Web Development, Database Management, Mathematics, AI/ML, and Cybersecurity—clearly distinguishing quiz scores from self-reported skills.
- **AI Career Intelligence & Personalised Roadmaps**: Powered by Gemini AI (`gemini-4-hydrogen`) on the backend with strict JSON schema validation and a clearly labeled deterministic rule-based fallback engine.
- **Project Discovery & "Build This" Workspace**: Category & difficulty filters, recommendation explanations, duplicate-build protection, and persistent task checklists.
- **Student Dashboard, Portfolio & Progress Analytics**: Answers *"Where am I now?"*, *"Where do I want to go?"*, and *"What should I do next?"* alongside transparent Recharts visualizations.

## 5. Technology Stack
- **Frontend**: React 19, Vite, TypeScript, Tailwind CSS v4, React Router, Axios, Lucide React, Recharts.
- **Backend**: Node.js, Express.js, JWT (`jsonwebtoken`), `bcryptjs`.
- **Database**: Embedded relational SQLite (`node:sqlite` with foreign keys) + MySQL 8.0 reference DDL (`server/database/schema_mysql.sql`).
- **AI**: Google `@google/genai` SDK (`gemini-4-hydrogen`) executed strictly server-side with structured JSON schemas.

## 6. Architecture Overview
```
src/                  React SPA (Landing, Auth, Onboarding, Explorer, Assessment, AI Analysis, Roadmap, Projects, Workspace, Portfolio, Analytics)
src/utils/            Pure decoupled calculation, scoring, validation, and rule-based fallback logic + node:test suite
server.ts             Express server + Vite middleware (port 3000) + /api/health
server/database/      SQLite initialization/seed (db.ts) & MySQL DDL (schema_mysql.sql)
server/middleware/    JWT + HttpOnly cookie + CSRF origin/header verification
server/services/      Server-side Gemini AI integration + schema validation
server/routes/        Modular REST endpoints (/api/auth, /api/student, /api/careers, /api/assessments, /api/ai, /api/roadmaps, /api/projects, /api/portfolio, /api/dashboard, /api/analytics)
```

## 7. Database Setup
The application automatically initializes and seeds the relational SQLite database (`data/devora.sqlite`) on server startup with 10 careers, 14 assessment questions, 12 projects, and a demo student profile. For external MySQL deployments, use `server/database/schema_mysql.sql`.

## 8. Environment Variables
Configured in `.env` (see `.env.example`):
- `GEMINI_API_KEY`: Server-side Gemini API key (if omitted, Devora automatically switches to its clearly labeled deterministic rule-based fallback engine).
- `APP_URL`: Public application URL.

## 9. Installation & Running Instructions
```bash
# 1. Install dependencies
npm install

# 2. Run unit tests for core career & scoring logic
npx --yes tsx --test src/utils/careerLogic.test.ts

# 3. Start full-stack development server (Express + Vite on port 3000)
npm run dev

# 4. Production build & start
npm run build
npm start
```

## 10. AI Integration Explanation
- All AI calls run exclusively on the backend (`server/services/aiService.ts`) using `@google/genai` (`gemini-4-hydrogen`) with `responseMimeType: "application/json"` and strict `responseSchema` enforcement.
- Every AI payload is validated before saving or displaying (`validateAnalysisPayload` and `validateRoadmapPayload`).
- If `GEMINI_API_KEY` is unavailable or returns an error, Devora falls back to `buildRuleBasedAnalysis` / `buildRuleBasedRoadmap` and explicitly labels the output source in the UI—never falsely presenting fallback output as LLM-generated.

## 11. Demo Account Credentials
You can register a new student account or sign in immediately via the **"Use Demo Student Account"** button on `/login`:
- **Email:** `demo@devora.dev`
- **Password:** `DevoraDemo2026!`

## 12. Screenshots & Working Demonstration Video
- **Screenshots:** Add captured screenshots of the Landing Page, Dashboard, AI Career Intelligence, and Build Workspace under `docs/screenshots/`.
- **Mandatory Demonstration Video Link (Google Drive):** `[Add accessible Google Drive screen-recording link here before submission]`

## 13. Limitations & Future Improvements
- **Current Limitations**: Uses embedded SQLite out-of-the-box for zero-config execution (with MySQL schema provided for hosted migration); quiz bank contains 14 foundational questions.
- **Future Improvements**: GitHub OAuth repository import for automatic README/commit verification, adaptive difficulty quizzes, and peer/mentor code review rubrics.
