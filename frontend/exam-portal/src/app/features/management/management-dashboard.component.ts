import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ExamApiService } from '../../core/services/exam-api.service';

@Component({
  selector: 'app-management-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <h1 style="color: var(--navy); margin-bottom:0.25rem;">Academic Management Portal</h1>
    <p style="color: var(--muted); margin-top:0;">Logged in as {{ auth.currentUser()?.fullName }} ({{ auth.currentUser()?.role }})</p>
    <div class="grid-4">
      <div class="card"><div style="color:var(--muted); font-size:0.85rem;">Assigned Courses</div><div style="font-size:1.9rem; font-weight:800; color:var(--navy);">{{ courses().length }}</div></div>
      <div class="card"><div style="color:var(--muted); font-size:0.85rem;">Question Bank Items</div><div style="font-size:1.9rem; font-weight:800; color:var(--teal);">{{ questions().length }}</div></div>
      <div class="card"><div style="color:var(--muted); font-size:0.85rem;">Total Exams</div><div style="font-size:1.9rem; font-weight:800; color:var(--navy);">{{ exams().length }}</div></div>
      <div class="card"><div style="color:var(--muted); font-size:0.85rem;">Published Exams</div><div style="font-size:1.9rem; font-weight:800; color:var(--success);">{{ publishedCount() }}</div></div>
    </div>
    <div class="card">
      <h3 style="margin-top:0; color:var(--navy);">Quick Actions</h3>
      <div style="display:flex; gap:0.75rem; flex-wrap:wrap;">
        <a routerLink="/manage/questions" class="btn btn-primary">+ Add Questions</a>
        <a routerLink="/manage/exams" class="btn btn-teal">+ Create and Schedule Exam</a>
        <a routerLink="/manage/reports" class="btn btn-outline">Review Exam Reports</a>
        <a routerLink="/manage/users" class="btn btn-outline">Manage Student Enrollments</a>
      </div>
    </div>
  `
})
export class ManagementDashboardComponent implements OnInit {
  auth = inject(AuthService);
  private api = inject(ExamApiService);
  courses = signal<any[]>([]);
  questions = signal<any[]>([]);
  exams = signal<any[]>([]);
  ngOnInit() {
    this.api.getMyCourses().subscribe(d => this.courses.set(d));
    this.api.getQuestions().subscribe(d => this.questions.set(d));
    this.api.getManagedExams().subscribe(d => this.exams.set(d));
  }
  publishedCount() { return this.exams().filter(e => e.status === 'PUBLISHED').length; }
}
