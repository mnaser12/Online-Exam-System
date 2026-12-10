import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <section class="card" style="padding: 2.25rem; margin-bottom: 1.5rem; border-left: 5px solid var(--teal);">
      <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1.5rem;">
        <div style="max-width: 660px;">
          <span class="role-tag" style="display: inline-block; margin-bottom: 0.75rem;">Academic Assessment Platform</span>
          <h1 style="margin: 0 0 0.75rem 0; color: var(--navy); font-size: 1.95rem; line-height: 1.25;">
            Welcome to GalaxyExam Portal
          </h1>
          <p style="margin: 0 0 1.25rem 0; color: var(--muted); font-size: 1rem; line-height: 1.6;">
            GalaxyExam Portal is a centralized online examination management system designed for universities and training institutions.
            It streamlines question bank authoring, timed digital assessments, automated grading, and transparent performance analytics across students, instructors, and administrators.
          </p>

          @if (auth.currentUser(); as user) {
            <div style="display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: center;">
              <a class="btn btn-primary" [routerLink]="user.role === 'STUDENT' ? '/student/dashboard' : '/manage/dashboard'">
                Go to Your {{ user.role === 'STUDENT' ? 'Student' : 'Management' }} Dashboard &rarr;
              </a>
              <span style="font-size: 0.88rem; color: var(--muted);">Signed in as <strong>{{ user.fullName }}</strong></span>
            </div>
          } @else {
            <div style="display: flex; flex-wrap: wrap; gap: 0.75rem;">
              <a class="btn btn-primary" routerLink="/login">Login to Portal</a>
              <a class="btn btn-teal" routerLink="/register">Register as Student</a>
            </div>
          }
        </div>

        <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: 10px; padding: 1.25rem; min-width: 250px;">
          <div style="font-weight: 700; color: var(--navy); margin-bottom: 0.6rem; font-size: 0.95rem;">
            Quick Portal Access
          </div>
          <ul style="list-style: none; padding: 0; margin: 0; display: grid; gap: 0.55rem; font-size: 0.88rem;">
            <li>
              <a [routerLink]="auth.hasRole(['STUDENT']) ? '/student/exams' : '/login'" style="color: var(--teal); font-weight: 600; text-decoration: none;">
                &bull; Student Exam Center &rarr;
              </a>
            </li>
            <li>
              <a [routerLink]="auth.hasRole(['INSTRUCTOR', 'ADMIN']) ? '/manage/exams' : '/login'" style="color: var(--navy); font-weight: 600; text-decoration: none;">
                &bull; Instructor Exam Studio &rarr;
              </a>
            </li>
            <li>
              <a routerLink="/register" style="color: var(--muted); font-weight: 600; text-decoration: none;">
                &bull; New Student Self-Registration &rarr;
              </a>
            </li>
          </ul>
        </div>
      </div>
    </section>

    <h2 style="color: var(--navy); font-size: 1.25rem; margin: 0 0 0.85rem 0;">Main Platform Features</h2>
    <section class="grid-2" style="margin-bottom: 1.5rem;">
      <div class="card">
        <h3 style="margin-top: 0; color: var(--navy); font-size: 1.05rem;">Timed Online Examinations</h3>
        <p style="margin: 0; color: var(--muted); font-size: 0.9rem; line-height: 1.55;">
          Live countdown timers, automatic answer saving during active sessions, and automatic submission when time expires.
        </p>
      </div>
      <div class="card">
        <h3 style="margin-top: 0; color: var(--navy); font-size: 1.05rem;">Automated Grading and Analytics</h3>
        <p style="margin: 0; color: var(--muted); font-size: 0.9rem; line-height: 1.55;">
          Instant scoring for Multiple Choice and True/False questions with controlled result release and question-level breakdowns.
        </p>
      </div>
      <div class="card">
        <h3 style="margin-top: 0; color: var(--navy); font-size: 1.05rem;">Structured Course Question Banks</h3>
        <p style="margin: 0; color: var(--muted); font-size: 0.9rem; line-height: 1.55;">
          Instructors organize reusable questions by course, difficulty level, and mark weight, building balanced exams in minutes.
        </p>
      </div>
      <div class="card">
        <h3 style="margin-top: 0; color: var(--navy); font-size: 1.05rem;">Role-Based Access Control</h3>
        <p style="margin: 0; color: var(--muted); font-size: 0.9rem; line-height: 1.55;">
          Dedicated workspaces and protected routes separating Student exam-taking views from Instructor and Admin management tools.
        </p>
      </div>
    </section>

    <section class="grid-2" style="margin-bottom: 1.5rem;">
      <div class="card">
        <h3 style="margin-top: 0; color: var(--teal); font-size: 1.1rem;">For Students</h3>
        <p style="color: var(--muted); font-size: 0.9rem; line-height: 1.55;">
          Self-register with your academic student number, enroll in courses, take scheduled exams within active windows, and review released grades.
        </p>
        <div style="display: flex; gap: 0.6rem; flex-wrap: wrap;">
          <a class="btn btn-sm btn-teal" routerLink="/register">Create Student Account</a>
          <a class="btn btn-sm btn-outline" [routerLink]="auth.hasRole(['STUDENT']) ? '/student/dashboard' : '/login'">Student Portal</a>
        </div>
      </div>

      <div class="card">
        <h3 style="margin-top: 0; color: var(--navy); font-size: 1.1rem;">For Instructors and Administrators</h3>
        <p style="color: var(--muted); font-size: 0.9rem; line-height: 1.55;">
          Author course question banks, configure exam schedules and passing thresholds, publish assessments, monitor attempt reports, and manage enrollments.
        </p>
        <div style="display: flex; gap: 0.6rem; flex-wrap: wrap;">
          <a class="btn btn-sm btn-primary" [routerLink]="auth.hasRole(['INSTRUCTOR', 'ADMIN']) ? '/manage/dashboard' : '/login'">Instructor Portal</a>
        </div>
      </div>
    </section>

    <section class="card" style="background: #f8fafc;">
      <h2 style="margin-top: 0; color: var(--navy); font-size: 1.2rem;">Examination Rules and Platform Usage</h2>
      <div class="grid-2" style="gap: 1rem;">
        <div>
          <strong style="color: var(--navy); font-size: 0.92rem;">1. Authorized Enrollment Required</strong>
          <p style="margin: 0.25rem 0 0.85rem 0; color: var(--muted); font-size: 0.88rem;">
            Students may only launch exams for courses in which they are actively enrolled and only while the exam status is Published.
          </p>
          <strong style="color: var(--navy); font-size: 0.92rem;">2. Strict Time Windows and Duration</strong>
          <p style="margin: 0.25rem 0 0 0; color: var(--muted); font-size: 0.88rem;">
            Each exam enforces a start deadline, end deadline, and fixed countdown duration. Unsubmitted answers are automatically submitted when time runs out.
          </p>
        </div>
        <div>
          <strong style="color: var(--navy); font-size: 0.92rem;">3. Attempt Limits and Single Submission</strong>
          <p style="margin: 0.25rem 0 0.85rem 0; color: var(--muted); font-size: 0.88rem;">
            Attempts are capped per exam policy. Once an attempt is submitted, answers are locked and cannot be modified or resubmitted.
          </p>
          <strong style="color: var(--navy); font-size: 0.92rem;">4. Result Publication Policy</strong>
          <p style="margin: 0.25rem 0 0 0; color: var(--muted); font-size: 0.88rem;">
            Detailed question-by-question answer keys and score breakdowns become visible only after the course instructor releases exam results.
          </p>
        </div>
      </div>
    </section>
  `
})
export class HomeComponent {
  auth = inject(AuthService);
}
