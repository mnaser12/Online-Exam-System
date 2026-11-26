# GalaxyExam Portal — One-Click Launch

## Prerequisites
- **Oracle Database (19c / 21c / 23ai)** running locally
- **.NET 8 SDK**
- **Node.js (v18+)** and **Angular CLI** (`npm install -g @angular/cli`)

## How to Run (1 Step)
1. Ensure your Oracle credentials in `backend/ExamSystem.API/appsettings.json` match your local Oracle instance, then **double-click `START_PROJECT.bat`** (or run `.\START_PROJECT.bat` in PowerShell).
   - It automatically executes `01_schema_ddl.sql` and `02_seed_data.sql`, launches the ASP.NET Core API (`http://localhost:5135`), installs Angular packages if missing, and opens `ng serve -o` (`http://localhost:4200`).

## Demo Accounts (Password: `Password123!`)
- **Admin:** `admin@galaxyexam.edu`
- **Instructor:** `tariq.mansoor@galaxyexam.edu`
- **Student:** `sara.haddad@student.edu`
