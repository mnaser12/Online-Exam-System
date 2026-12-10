# GalaxyExam Online Examination System

Enterprise academic assessment platform built with **Angular**, **ASP.NET Core Web API** (Clean Architecture), and **Oracle Database** (`EXAM_ADMIN` schema). Designed to streamline university exam administration, enforce assessment integrity, and eliminate manual grading bottlenecks.

---

## Executive Summary and Business Value

Traditional paper based and fragmented digital assessments create high administrative overhead, delayed grading cycles, and inconsistent access control. **GalaxyExam** unifies course delivery, question authoring, timed exam execution, and automated result publication into a single auditable system:

* **Operational Efficiency:** Automates objective question scoring (`MCQ` and `TRUE_FALSE`), pass/fail classification, and grade aggregation—reducing post exam turnaround time from days to seconds.
* **Governance and Role Segregation:** Enforces strict separation of duties across **Admin**, **Instructor**, and **Student** roles via stateless JWT authentication and route guards.
* **Assessment Integrity and Auditability:** Enforces exam availability windows, duration limits, attempt caps, and server side score validation while preserving full attempt and answer audit trails in Oracle.
* **Maintainable Enterprise Architecture:** Decouples business rules from database and UI layers using Clean Architecture so institutions can extend grading policies or swap infrastructure with minimal regression risk.

---

## Architecture and Tech Stack

| Layer | Technology | Engineering Role |
| :--- | :--- | :--- |
| **Frontend** | Angular, TypeScript, HTML, CSS | Role specific portals, countdown exam runner, results dashboard, and instructor management suite (`frontend/exam-portal`). |
| **Backend API** | C#, ASP.NET Core Web API | Clean Architecture (`Domain`, `Application`, `Infrastructure`, `API`), JWT authorization, domain exception middleware, and REST APIs (`backend/`). |
| **Database** | Oracle Database (`XEPDB1`), PL/SQL | Normalized 8 table schema (`USERS`, `COURSES`, `ENROLLMENTS`, `QUESTIONS`, `EXAMS`, `EXAM_QUESTIONS`, `EXAM_ATTEMPTS`, `STUDENT_ANSWERS`), stored procedures, and transactional seed scripts (`database/`). |

---

## Quick Start

1. **Initialize Oracle Database:** Run `database/00_baseline_schema.sql`, `database/01_db_improvements_and_stored_procedures.sql`, and `database/02_seed_data.sql` in `XEPDB1` (`EXAM_ADMIN`).
2. **Configure Backend Secrets:** Set `ConnectionStrings:OracleConnection` and `Jwt:Key` via .NET User Secrets for `backend/ExamSystem.API/ExamSystem.API.csproj`.
3. **Verify API Endpoint:** Confirm `frontend/exam-portal/src/environments/environment.ts` points `apiBaseUrl` to `http://127.0.0.1:5135/api`.
4. **Launch Application:** Run `.\START_PROJECT.bat` from the repository root and open `http://localhost:4200`.

---

## Demo Accounts (Password: `Password123!`)

| Role | Email | Access Scope |
| :--- | :--- | :--- |
| **Admin** | `admin@galaxyexam.edu` | System governance, user provisioning, and platform oversight |
| **Instructor** | `tariq.mansoor@galaxyexam.edu` | Course management, question bank authoring, exam scheduling, and reports |
| **Student** | `sara.haddad@student.edu` | Course enrollment view, timed exam execution, and released grades |
