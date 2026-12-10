import { Routes } from '@angular/router';
import { roleGuard } from './core/guards/role.guard';
import { HomeComponent } from './features/public/home.component';
import { LoginComponent } from './features/public/login.component';
import { RegisterComponent } from './features/public/register.component';
import { StudentDashboardComponent } from './features/student/student-dashboard.component';
import { StudentCoursesComponent } from './features/student/student-courses.component';
import { StudentExamsComponent } from './features/student/student-exams.component';
import { ExamRunnerComponent } from './features/student/exam-runner.component';
import { StudentResultsComponent } from './features/student/student-results.component';
import { ManagementDashboardComponent } from './features/management/management-dashboard.component';
import { QuestionBankComponent } from './features/management/question-bank.component';
import { ExamManagementComponent } from './features/management/exam-management.component';
import { ExamReportsComponent } from './features/management/exam-reports.component';
import { UserManagementComponent } from './features/management/user-management.component';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'student/dashboard', component: StudentDashboardComponent, canActivate: [roleGuard(['STUDENT'])] },
  { path: 'student/courses', component: StudentCoursesComponent, canActivate: [roleGuard(['STUDENT'])] },
  { path: 'student/exams', component: StudentExamsComponent, canActivate: [roleGuard(['STUDENT'])] },
  { path: 'student/exam-runner/:examId', component: ExamRunnerComponent, canActivate: [roleGuard(['STUDENT'])] },
  { path: 'student/results', component: StudentResultsComponent, canActivate: [roleGuard(['STUDENT'])] },
  { path: 'manage/dashboard', component: ManagementDashboardComponent, canActivate: [roleGuard(['INSTRUCTOR', 'ADMIN'])] },
  { path: 'manage/questions', component: QuestionBankComponent, canActivate: [roleGuard(['INSTRUCTOR', 'ADMIN'])] },
  { path: 'manage/exams', component: ExamManagementComponent, canActivate: [roleGuard(['INSTRUCTOR', 'ADMIN'])] },
  { path: 'manage/reports', component: ExamReportsComponent, canActivate: [roleGuard(['INSTRUCTOR', 'ADMIN'])] },
  { path: 'manage/users', component: UserManagementComponent, canActivate: [roleGuard(['INSTRUCTOR', 'ADMIN'])] },
  { path: '**', redirectTo: '' }
];
