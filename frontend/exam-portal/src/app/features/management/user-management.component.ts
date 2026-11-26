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
            <option value="">All Roles</option><option value="STUDENT">Students</option><option value="INSTRUCTOR">Instructors</option><option value="ADMIN">Admins</option>
          </select>
        </div>
        <button class="btn btn-primary" (click)="loadUsers()">Search</button>
      </div>
    </div>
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
                        <a href="javascript:void(0)" (click)="unenroll(u.userId, c.courseId)" style="color:inherit; margin-left:4px; text-decoration:none;">•</a>
                      </span>
                    }
                  </div>
                  <select class="form-control" style="padding:0.25rem 0.5rem; font-size:0.82rem; width:auto;" (change)="enroll(u.userId, $any($event.target).value); $any($event.target).value=''">
                    <option value="">+ Enroll in course...</option>
                    @for (c of courses(); track c.courseId) { <option [value]="c.courseId">{{ c.courseCode }} • {{ c.courseName }}</option> }
                  </select>
                } @else { <span style="color:var(--muted);">•</span> }
              </td>
              <td><span class="badge" [ngClass]="u.isActive ? 'badge-active' : 'badge-inactive'">{{ u.isActive ? 'ACTIVE' : 'DEACTIVATED' }}</span></td>
              <td>
                @if (auth.hasRole(['ADMIN']) && u.userId !== auth.currentUser()?.userId) {
                  <button class="btn btn-sm" [ngClass]="u.isActive ? 'btn-danger' : 'btn-teal'" (click)="toggleActive(u)">
                    {{ u.isActive ? 'Deactivate' : 'Activate' }}
                  </button>
                }
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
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
  searchTerm = '';
  roleFilter = '';

  ngOnInit() { this.api.getPublicCourses().subscribe(d => this.courses.set(d)); this.loadUsers(); }
  loadUsers() { this.api.searchUsers(this.searchTerm, this.roleFilter).subscribe(d => this.users.set(d)); }
  enroll(studentId: number, courseIdStr: string) {
    if (!courseIdStr) return;
    this.api.enrollStudent(studentId, Number(courseIdStr)).subscribe({ next: () => this.loadUsers(), error: (e) => alert(e.error?.message || 'Enrollment failed.') });
  }
  unenroll(studentId: number, courseId: number) { this.api.unenrollStudent(studentId, courseId).subscribe(() => this.loadUsers()); }
  toggleActive(u: any) { this.api.setAccountStatus(u.userId, !u.isActive).subscribe(() => this.loadUsers()); }
}
