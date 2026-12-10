# GalaxyExam Online Examination System

Full stack academic examination platform built with **Angular**, **ASP.NET Core Web API** following Clean Architecture, and **Oracle Database** (`EXAM_ADMIN` schema).

## Key Capabilities
* **Role Based Access Control:** Stateless JWT authentication separating **Admin**, **Instructor**, and **Student** permissions across API endpoints and Angular route guards.
* **Academic and Question Bank Management:** Course catalog (`CS301`, `SE402`, `IT210`), student enrollments, and reusable question banks (`MCQ` and `TRUE_FALSE`) with weighted marks.
* **Timed Exam Engine and Automated Grading:** Configurable exam windows, duration limits, attempt caps, automatic scoring, pass/fail evaluation, and controlled result release.
* **Relational Database Integrity:** Normalized 8 table Oracle schema (`USERS`, `COURSES`, `ENROLLMENTS`, `QUESTIONS`, `EXAMS`, `EXAM_QUESTIONS`, `EXAM_ATTEMPTS`, `STUDENT_ANSWERS`) with stored procedures and idempotent PL/SQL seed scripts.

## Architecture and Tech Stack
| Layer | Technology | Responsibilities |
| :--- | :--- | :--- |
| **Frontend** | Angular, TypeScript, HTML, CSS | Role dashboards, exam runner with countdown timer, results view, and instructor management portal (`frontend/exam-portal`). |
| **Backend API** | C#, ASP.NET Core Web API | Clean Architecture layers (`Domain`, `Application`, `Infrastructure`, `API`), JWT auth, exception middleware, and REST endpoints (`backend/`). |
| **Database** | Oracle Database (`XEPDB1`), PL/SQL | Baseline DDL, stored procedures, constraints, and transactional seed scripts (`database/`). |

## Quick Start
1. Execute `database/00_baseline_schema.sql`, `database/01_db_improvements_and_stored_procedures.sql`, and `database/02_seed_data.sql` in Oracle (`XEPDB1`, schema `EXAM_ADMIN`).
2. Set `ConnectionStrings:OracleConnection` and `Jwt:Key` via .NET User Secrets for `backend/ExamSystem.API/ExamSystem.API.csproj`.
3. Verify `frontend/exam-portal/src/environments/environment.ts` points `apiBaseUrl` to `http://127.0.0.1:5135/api`.
4. Run `.\START_PROJECT.bat` from the repository root and open `http://localhost:4200`.

## Demo Accounts (Password: `Password123!`)
| Role | Email | Access Scope |
| :--- | :--- | :--- |
| **Admin** | `admin@galaxyexam.edu` | System administration and user management |
| **Instructor** | `tariq.mansoor@galaxyexam.edu` | Courses, question bank, exam creation, and reports |
| **Student** | `sara.haddad@student.edu` | Enrolled courses, active exams, and released grades |
