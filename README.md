# GalaxyExam Online Examination System

[![GalaxyExam CI Build](https://github.com/nasermohammad-beep/Online-Exam-System/actions/workflows/build.yml/badge.svg?branch=main)](https://github.com/nasermohammad-beep/Online-Exam-System/actions/workflows/build.yml)

Enterprise academic assessment platform built with **Angular**, **ASP.NET Core Web API** (Clean Architecture), and **Oracle Database** (`EXAM_ADMIN` schema). Connects academic administrators, instructors, and learners from exam preparation through automated scoring and controlled result publication.

## Executive Summary and Business Value

Traditional paper based and fragmented digital assessments create heavy administrative workload, scattered student records, and slow manual grading cycles. **GalaxyExam** unifies course delivery, question authoring, timed exam execution, and grade release into a single auditable system:

* **Operational Efficiency:** Replaces repetitive manual setup and grading with centralized question banks and instant automated scoring for objective questions (`MCQ` and `TRUE_FALSE`).
* **Governance and Role Segregation:** Enforces strict separation of duties across **Admin**, **Instructor**, and **Student** workspaces via stateless JWT authentication and route guards.
* **Assessment Integrity and Auditability:** Enforces exam availability windows, duration limits, auto saved student sessions, attempt caps, and server side score validation backed by Oracle audit trails.
* **Maintainable Enterprise Architecture:** Decouples business rules from database and UI layers using Clean Architecture so institutions can extend evaluation rules with minimal regression risk.

## Five Stage Assessment Workflow

| Stage | Operational Owner | Platform Capability |
| :--- | :--- | :--- |
| **1. Prepare** | Instructor | Author reusable course question banks (`MCQ` and `TRUE_FALSE`) with difficulty tiers and weighted marks. |
| **2. Schedule** | Instructor | Configure exam windows, duration limits, passing thresholds, and maximum allowed attempts. |
| **3. Deliver** | Student | Execute timed assessments in a distraction free runner with continuous response auto save. |
| **4. Evaluate** | System Engine | Automatically grade submitted objective responses, calculate totals, and classify pass or fail status. |
| **5. Publish** | Instructor and Admin | Audit cohort attempts and release verified scorecards to students on demand. |

## Architecture and Tech Stack

| Layer | Technology | Engineering Role |
| :--- | :--- | :--- |
| **Frontend** | Angular, TypeScript, HTML, CSS | Role specific workspaces, countdown exam runner, results dashboard, and management portal (`frontend/exam-portal`). |
| **Backend API** | C#, ASP.NET Core Web API | Clean Architecture (`Domain`, `Application`, `Infrastructure`, `API`), JWT authorization, domain exception middleware, and REST APIs (`backend/`). |
| **Database** | Oracle Database (`XEPDB1`), PL/SQL | Normalized 8 table schema (`USERS`, `COURSES`, `ENROLLMENTS`, `QUESTIONS`, `EXAMS`, `EXAM_QUESTIONS`, `EXAM_ATTEMPTS`, `STUDENT_ANSWERS`), stored procedures, and transactional seed scripts (`database/`). |

## Quick Start

1. **Initialize Oracle Database:** Run `database/00_baseline_schema.sql`, `database/01_db_improvements_and_stored_procedures.sql`, and `database/02_seed_data.sql` in `XEPDB1` (`EXAM_ADMIN`).
2. **Configure Backend Secrets:** Set `ConnectionStrings:OracleConnection` and `Jwt:Key` via .NET User Secrets for `backend/ExamSystem.API/ExamSystem.API.csproj`.
3. **Verify API Endpoint:** Confirm `frontend/exam-portal/src/environments/environment.ts` points `apiBaseUrl` to `http://127.0.0.1:5135/api`.
4. **Launch Application:** On Windows, run `.\START_PROJECT.bat` from the repository root. On macOS or Linux, start the API with `dotnet run --project backend/ExamSystem.API` and the Angular app with `npm start` inside `frontend/exam-portal`, then open `http://localhost:4200`.

## Demo Accounts (Password: `Password123!`)

| Role | Email | Workspace Scope |
| :--- | :--- | :--- |
| **Admin** | `admin@galaxyexam.edu` | Central user provisioning, course catalog assignments, enrollment oversight, and institutional monitoring |
| **Instructor** | `tariq.mansoor@galaxyexam.edu` | Reusable question banks, exam scheduling and rules, attempt audits, and controlled grade release |
| **Student** | `sara.haddad@student.edu` | Course and schedule visibility, timed auto saved exam execution, and released grade transparency |
