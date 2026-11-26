import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ExamApiService } from '../../core/services/exam-api.service';

@Component({
  selector: 'app-student-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <h1 style="color: var(--navy); margin-bottom: 0.25rem;">Welcome, {{ auth.currentUser()?.fullName }}</h1>
    <p style="color: var(--muted); margin-top: 0;">Student ID: {{ auth.currentUser()?.studentNumber || 'N/A' }}</p>
    <div class="grid-3">
      <div class="card">
        <div style="color: var(--muted); font-size: 0.85rem;">Enrolled Courses</div>
        <div style="font-size: 2rem; font-weight: 800; color: var(--navy);">{{ courses().length }}</div>
        <a routerLink="/student/courses" style="font-size: 0.85rem; color: var(--teal);">View courses &rarr;</a>
      </div>
      <div class="card">
        <div style="color: var(--muted); font-size: 0.85rem;">Scheduled and Available Exams</div>
        <div style="font-size: 2rem; font-weight: 800; color: var(--teal);">{{ activeExamsCount() }}</div>
        <a routerLink="/student/exams" style="font-size: 0.85rem; color: var(--teal);">Go to exams &rarr;</a>
      </div>
      <div class="card">
        <div style="color: var(--muted); font-size: 0.85rem;">Completed Attempts</div>
        <div style="font-size: 2rem; font-weight: 800; color: var(--navy);">{{ results().length }}</div>
        <a routerLink="/student/results" style="font-size: 0.85rem; color: var(--teal);">View results &rarr;</a>
      </div>
    </div>
    <div class="card">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.75rem;">
        <h3 style="margin:0; color: var(--navy);">Upcoming and Active Examinations</h3>
        <a routerLink="/student/exams" class="btn btn-sm btn-outline">All Exams</a>
      </div>
      @if (exams().length === 0) {
        <p style="color: var(--muted);">No examinations scheduled for your enrolled courses yet.</p>
      } @else {
        <table>
          <thead><tr><th>Course</th><th>Exam Title</th><th>Duration</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            @for (ex of exams(); track ex.examId) {
              <tr>
                <td><strong>{{ ex.courseCode }}</strong></td>
                <td>{{ ex.title }}</td>
                <td>{{ ex.durationMinutes }} mins</td>
                <td><span class="badge" [ngClass]="'badge-' + ex.computedStatus.toLowerCase()">{{ ex.computedStatus }}</span></td>
                <td>
                  @if (ex.canStart) {
                    <a [routerLink]="['/student/exam-runner', ex.examId]" class="btn btn-sm btn-teal">
                      {{ ex.computedStatus === 'IN_PROGRESS' ? 'Resume Exam' : 'Start Exam' }}
                    </a>
                  } @else {
                    <span style="color: var(--muted); font-size: 0.84rem;">•</span>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </div>
  `
})
export class StudentDashboardComponent implements OnInit {
  auth = inject(AuthService);
  private api = inject(ExamApiService);
  courses = signal<any[]>([]);
  exams = signal<any[]>([]);
  results = signal<any[]>([]);

  ngOnInit() {
    this.api.getMyCourses().subscribe(d => this.courses.set(d));
    this.api.getStudentExams().subscribe(d => this.exams.set(d));
    this.api.getStudentResults().subscribe(d => this.results.set(d));
  }
  activeExamsCount() {
    return this.exams().filter(e => ['AVAILABLE', 'UPCOMING', 'IN_PROGRESS'].includes(e.computedStatus)).length;
  }
}
