# Confido AI - Project Context

This document maintains the up-to-date context, architecture, and sprint progress for Confido AI. 
**ALL AGENTS MUST UPDATE THIS FILE WHENEVER NEW FEATURES ARE BUILT, ARCHITECTURE CHANGES, OR SPRINT MILESTONES ARE REACHED.**

## 1. Project Overview
Confido AI is a comprehensive Hiring Intelligence Platform bridging candidates and recruiters. It goes beyond basic tracking by actively analyzing candidate readiness, parsing resumes, scraping GitHub, generating dynamic AI interviews, and outputting Placement Readiness scores backed by extracted evidence.

### Tech Stack
* **Frontend**: Next.js, React, Tailwind CSS, TanStack Query, Recharts, Lucide React
* **Backend**: Node.js, Express.js, MongoDB (Mongoose), JWT Auth, WebSpeech API / Whisper

---

## 2. Completed Sprints

### Sprint 1: Foundation & APIs
* Removed all mock data and established real DB connections to MongoDB.
* Created foundational backend APIs for Authentication, Dashboard, Resumes, and Interviews.
* Migrated frontend to use TanStack Query for robust data fetching.
* Built Recruiter Dashboard with real data fetching.

### Sprint 2: Resume & Placement Readiness (V1)
* **Resume Upload Pipeline**: Added resume parsing capabilities.
* **GitHub Analysis**: Added basic GitHub profile integration.
* **Skill Gap Analysis**: Extracted candidate skills and compared them to job role expectations.
* **Placement Readiness Score**: Created a weighted score evaluating Technical Skills, Resume Quality, Projects, GitHub, Experience, and Consistency.
* **Student Dashboard**: Fully linked to the DB, showing real readiness scores and parsed data.

### Sprint 2.5: Intelligence Engine V2 (Production Grade)
* **ATS Intelligence**: Advanced resume parsing matching against Job Descriptions.
* **Semantic Matching**: Replaced basic keyword tracking with contextual concept extraction.
* **Evidence Engine**: Grounded AI outputs. Every score provides a specific `claim`, a `proof` (quote), and a `verdict`.
* **Confidence & Benchmark Engine**: Contextualized scores relative to the market and added AI confidence metrics.

### Sprint 3: AI Interview Intelligence Engine (COMPLETE)
* **Multi-Dimensional Scoring**: Evaluates answers based on Technical, Communication, Confidence, Problem Solving, and Clarity metrics.
* **Adaptive Question Generation**: Uses parsed resume data (`project_discussion`) to ask specific questions about candidate projects. Automatically generates follow-ups if an answer scores poorly (< 55%).
* **Voice Architecture**: Integrated WebSpeech API for frictionless dictation. Fallback to offline Whisper API available.
* **Safety**: Added rigorous prompt-injection sanitization to all candidate input/speech.
* **Readiness Integration**: The interview score accounts for 20% of the overall Placement Readiness Score.
* **Reporting**: Added a rich report page (`/dashboard/interview/[id]/report`) with Recharts radar/bar visualizations and expandable evidence cards. The Next.js frontend is fully compiled and error-free.

---

## 3. Database Architecture (Key Models)

* **User**: Auth, Profile completeness, career tracking (Current Role, Target Role), unified `careerReadiness`.
* **Resume**: Tracks ATS scores, matched/missing keywords, extracted skills, and full text.
* **PlacementReadiness**: Aggregated scoring. Tracks `readinessScore` and `categoryScores` (including `interview`), stores full parsed resume structure, and `missingSkills`.
* **Interview**: Tracks interview session state, questions, answers, multi-dimensional `scores` (overall, technical, communication, etc.), `evidence` quotes, `fillerWordCount`, and `readinessImpact`.
* **HistoryTimeline**: Logs events like resume uploads and interview completions, persisting snapshots of readiness scores.
* **JobRole**: Standardized benchmark models containing expected skills, toolsets, and project counts for different roles.

---

## 4. Operational Rules for Agents
* **No Mock Data**: Confido AI uses real MongoDB connections. Never hardcode data.
* **Evidence-Based AI**: Do not generate random scores. All AI evaluations must extract a specific quote or reason from the user's input (`claim`, `proof`, `verdict`).
* **Microservice Architecture**: Use isolated services (`speechService`, `feedbackService`, `questionGenerator`, `answerEvaluator`) rather than massive controllers.
* **Design Excellence**: All UI components must look premium, modern, and utilize rich gradients/animations where appropriate.
