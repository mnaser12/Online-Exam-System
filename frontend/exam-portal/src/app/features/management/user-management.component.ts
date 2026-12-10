import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { ExamApiService } from '../../core/services/exam-api.service';

@Component({
  selector: 'app-user-management',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <h2 style="color: var(--navy);">Student and User Management</h2>
    <div class="card">
      <div style="display:flex; gap:0.75rem; flex-wrap:wrap; align-items:end;">
        <div class="form-group" style="margin:0; flex:1; min-width:220px;">
          <label>Search Name, Email, or Student Number</label>
          <input class="form-control" [(ngModel)]="searchTerm" (keyup.enter)="loadUsers()" placeholder="e.g., Sara or STU-2026" />
        </div>
        <div class="form-group" style="margin:0; width:170px;">
          <label>Role Filter</label>
          <select class="form-control" [(ngModel)]="roleFilter" (change)="loadUsers()">
            <option value="">All Roles</option>
            <option value="STUDENT">Students</option>
            <option value="INSTRUCTOR">Instructors</option>
            <option value="ADMIN">Admins</option>
          </select>
        </div>
        <button class="btn btn-primary" (click)="loadUsers()">Search</button>
      </div>
    </div>

    @if (msg()) { <div class="alert alert-success">{{ msg() }}</div> }
    @if (err()) { <div class="alert alert-error">{{ err() }}</div> }

    <div class="card">
      <table>
        <thead><tr><th>Name</th><th>Email and Student Number</th><th>Role</th><th>Enrolled Courses</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>
          @for (u of users(); track u.userId) {
            <tr>
              <td><strong>{{ u.fullName }}</strong></td>
              <td><div>{{ u.email }}</div>@if (u.studentNumber) { <small style="color:var(--muted);">{{ u.studentNumber }}</small> }</td>
              <td>{{ formatRole(u.role) }}</td>
              <td>
                @if (u.role === 'STUDENT') {
                  <div style="display:flex; gap:0.3rem; flex-wrap:wrap; margin-bottom:0.35rem;">
                    @for (c of u.enrolledCourses; track c.courseId) {
                      <span class="badge badge-in_progress">
                        {{ c.courseCode }}
                        <a href="javascript:void(0)" title="Unenroll" (click)="unenroll(u.userId, c.courseId)" style="color:inherit; margin-left:4px; text-decoration:none; font-weight:800;">&times;</a>
                      </span>
                    }
                  </div>
                  <select class="form-control" style="padding:0.25rem 0.5rem; font-size:0.82rem; width:auto;" (change)="enroll(u.userId, $any($event.target).value); $any($event.target).value=''">
                    <option value="">+ Enroll in course...</option>
                    @for (c of courses(); track c.courseId) { <option [value]="c.courseId">{{ c.courseCode }} — {{ c.courseName }}</option> }
                  </select>
                } @else { <span style="color:var(--muted);">—</span> }
              </td>
              <td><span class="badge" [ngClass]="u.isActive ? 'badge-active' : 'badge-inactive'">{{ u.isActive ? 'ACTIVE' : 'DEACTIVATED' }}</span></td>
              <td style="white-space:nowrap;">
                @if (u.role === 'STUDENT') {
                  <button class="btn btn-sm btn-outline" (click)="viewHistory(u.userId)">History</button>
                }
                @if (auth.hasRole(['ADMIN']) && u.userId !== auth.currentUser()?.userId) {
                  <button class="btn btn-sm" style="margin-left:0.35rem;" [ngClass]="u.isActive ? 'btn-danger' : 'btn-teal'" (click)="toggleActive(u)">
                    {{ u.isActive ? 'Deactivate' : 'Activate' }}
                  </button>
                }
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>

    @if (selectedHistory(); as h) {
      <div class="card" style="border-top: 4px solid var(--teal);">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.75rem;">
          <div>
            <h3 style="margin:0; color:var(--navy);">{{ h.fullName }} ({{ h.studentNumber || h.email }}) — Enrollment &amp; Exam History</h3>
          </div>
          <button class="btn btn-sm btn-outline" (click)="selectedHistory.set(null)">Close</button>
        </div>

        <h4 style="margin:0.5rem 0; color:var(--navy);">Course Enrollments ({{ h.enrollments.length }})</h4>
        @if (h.enrollments.length === 0) {
          <p style="color:var(--muted); font-size:0.88rem;">No course enrollments found.</p>
        } @else {
          <div style="display:flex; gap:0.5rem; flex-wrap:wrap; margin-bottom:1rem;">
            @for (en of h.enrollments; track en.courseId) {
              <span class="badge badge-in_progress">{{ en.courseCode }} — {{ en.courseName }} ({{ en.status }})</span>
            }
          </div>
        }

        <h4 style="margin:0.5rem 0; color:var(--navy);">Examination History ({{ h.examHistory.length }})</h4>
        @if (h.examHistory.length === 0) {
          <p style="color:var(--muted); font-size:0.88rem; margin:0;">No completed examination attempts recorded.</p>
        } @else {
          <table>
            <thead><tr><th>Course</th><th>Examination</th><th>Attempt</th><th>Submitted</th><th>Score</th><th>Outcome</th></tr></thead>
            <tbody>
              @for (ex of h.examHistory; track ex.attemptId) {
                <tr>
                  <td><strong>{{ ex.courseCode }}</strong></td>
                  <td>{{ ex.examTitle }}</td>
                  <td>#{{ ex.attemptNumber }}</td>
                  <td style="font-size:0.82rem;">{{ ex.submittedAt | date:'short' }}</td>
                  <td><strong>{{ ex.obtainedMarks }} / {{ ex.maxMarks }}</strong> ({{ ex.percentage }}%)</td>
                  <td>
                    <span class="badge" [ngClass]="ex.isPassed === 1 ? 'badge-pass' : (ex.isPassed === 0 ? 'badge-fail' : 'badge-completed')">
                      {{ ex.isPassed === 1 ? 'PASS' : (ex.isPassed === 0 ? 'FAIL' : 'GRADED') }}
                    </span>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>
    }
  `
})
export class UserManagementComponent implements OnInit {
  formatRole(role: string | null | undefined): string {
    if (!role) return '';
    const r = role.trim().toUpperCase();
    if (r === 'ADMIN' || r === 'SYSTEM_ADMIN' || r === 'SYSTEM ADMIN') return 'System Admin';
    if (r === 'INSTRUCTOR') return 'Instructor';
    if (r === 'STUDENT') return 'Student';
    return r.toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  }
  auth = inject(AuthService);
  private api = inject(ExamApiService);
  users = signal<any[]>([]);
  courses = signal<any[]>([]);
  selectedHistory = signal<any>(null);
  msg = signal('');
  err = signal('');
  searchTerm = '';
  roleFilter = 'STUDENT';

  ngOnInit() {
    this.api.getMyCourses().subscribe(d => this.courses.set(d));
    this.loadUsers();
  }
  loadUsers() { this.api.searchUsers(this.searchTerm, this.roleFilter).subscribe(d => this.users.set(d)); }
  enroll(studentId: number, courseIdStr: string) {
    if (!courseIdStr) return;
    this.msg.set(''); this.err.set('');
    this.api.enrollStudent(studentId, Number(courseIdStr)).subscribe({
      next: (res) => { this.msg.set(res.message); this.loadUsers(); },
      error: (e) => this.err.set(e.error?.message || 'Enrollment failed.')
    });
  }
  unenroll(studentId: number, courseId: number) {
    this.msg.set(''); this.err.set('');
    this.api.unenrollStudent(studentId, courseId).subscribe({
      next: (res) => { this.msg.set(res.message); this.loadUsers(); },
      error: (e) => this.err.set(e.error?.message || 'Unenroll failed.')
    });
  }
  toggleActive(u: any) {
    this.api.setAccountStatus(u.userId, !u.isActive).subscribe({
      next: (res) => { this.msg.set(res.message); this.loadUsers(); },
      error: (e) => this.err.set(e.error?.message || 'Status update failed.')
    });
  }
  viewHistory(studentId: number) {
    this.api.getStudentHistory(studentId).subscribe({
      next: (h) => this.selectedHistory.set(h),
      error: (e) => this.err.set(e.error?.message || 'Unable to load student history.')
    });
  }
}
