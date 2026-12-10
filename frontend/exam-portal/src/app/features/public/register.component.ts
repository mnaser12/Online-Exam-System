import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ExamApiService } from '../../core/services/exam-api.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div style="max-width: 520px; margin: 2rem auto;">
      <div class="card">
        <h2 style="margin-top:0; color: var(--navy);">Student Self-Registration</h2>
        <p style="color: var(--muted); font-size: 0.9rem;">Register for an examination account and select your enrolled courses.</p>
        @if (error()) { <div class="alert alert-error">{{ error() }}</div> }
        @if (success()) {
          <div class="alert alert-success">
            {{ success() }} Redirecting to Login... <a routerLink="/login" style="font-weight:700;">Proceed now &rarr;</a>
          </div>
        }
        <form (ngSubmit)="onRegister()">
          <div class="form-group">
            <label>Full Name *</label>
            <input class="form-control" [(ngModel)]="fullName" name="fullName" required placeholder="e.g., Layla Mansour" />
          </div>
          <div class="grid-2">
            <div class="form-group">
              <label>Email Address *</label>
              <input class="form-control" type="email" [(ngModel)]="email" name="email" required placeholder="layla@student.edu" />
            </div>
            <div class="form-group">
              <label>Student Number *</label>
              <input class="form-control" [(ngModel)]="studentNumber" name="studentNumber" required placeholder="STU-2026-003" />
            </div>
          </div>
          <div class="form-group">
            <label>Password (min 6 characters) *</label>
            <input class="form-control" type="password" [(ngModel)]="password" name="password" required minlength="6" />
          </div>
          @if (courses().length > 0) {
            <div class="form-group">
              <label>Initial Course Enrollments (Optional)</label>
              @for (c of courses(); track c.courseId) {
                <label style="display:flex; align-items:center; gap:0.5rem; font-weight:400; margin-bottom:0.35rem;">
                  <input type="checkbox" [checked]="selectedCourseIds.includes(c.courseId)" (change)="toggleCourse(c.courseId)" />
                  <span><strong>{{ c.courseCode }}</strong> — {{ c.courseName }}</span>
                </label>
              }
            </div>
          }
          <button class="btn btn-teal" style="width: 100%;" type="submit" [disabled]="loading()">
            {{ loading() ? 'Creating Account...' : 'Register Student Account' }}
          </button>
        </form>
        <div style="margin-top: 1rem; text-align: center; font-size: 0.88rem;">
          Already have an account? <a routerLink="/login" style="color: var(--navy); font-weight: 600;">Sign In</a>
        </div>
      </div>
    </div>
  `
})
export class RegisterComponent implements OnInit {
  private auth = inject(AuthService);
  private api = inject(ExamApiService);
  private router = inject(Router);
  fullName = '';
  email = '';
  studentNumber = '';
  password = '';
  selectedCourseIds: number[] = [];
  courses = signal<any[]>([]);
  loading = signal(false);
  error = signal('');
  success = signal('');

  ngOnInit() {
    if (this.auth.isLoggedIn()) {
      this.router.navigate([this.auth.hasRole(['STUDENT']) ? '/student/dashboard' : '/manage/dashboard']);
      return;
    }
    this.api.getPublicCourses().subscribe({ next: (data) => this.courses.set(data), error: () => {} });
  }

  toggleCourse(id: number) {
    this.selectedCourseIds = this.selectedCourseIds.includes(id)
      ? this.selectedCourseIds.filter(x => x !== id)
      : [...this.selectedCourseIds, id];
  }

  onRegister() {
    this.error.set('');
    this.success.set('');
    const trimmedName = this.fullName.trim();
    const trimmedEmail = this.email.trim();
    const trimmedStudentNum = this.studentNumber.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!trimmedName || !trimmedEmail || !trimmedStudentNum || this.password.length < 6) {
      this.error.set('Please complete all required fields (password must be at least 6 characters).');
      return;
    }
    if (!emailRegex.test(trimmedEmail)) {
      this.error.set('Please enter a valid email address.');
      return;
    }

    this.loading.set(true);
    this.auth.register({
      fullName: trimmedName, email: trimmedEmail, studentNumber: trimmedStudentNum,
      password: this.password, courseIds: this.selectedCourseIds
    }).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.success.set(res.message);
        this.fullName = this.email = this.studentNumber = this.password = '';
        this.selectedCourseIds = [];
        setTimeout(() => this.router.navigate(['/login']), 2000);
      },
      error: (err) => {
        this.loading.set(false);
        const valErr = err.error?.errors ? Object.values(err.error.errors).flat().join(' ') : '';
        this.error.set(err.error?.message || valErr || (err.status === 0 ? 'Backend API is not running on http://localhost:5135.' : 'HTTP ' + err.status + ' error.'));
      }
    });
  }
}
