import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ExamApiService } from '../../core/services/exam-api.service';

@Component({
  selector: 'app-student-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:1rem; margin-bottom:1.25rem;">
      <div>
        <h1 style="color: var(--navy); margin: 0 0 0.25rem 0;">Welcome, {{ auth.currentUser()?.fullName }}</h1>
        <p style="color: var(--muted); margin: 0;">Student ID: <strong>{{ auth.currentUser()?.studentNumber || 'N/A' }}</strong></p>
      </div>
      <div style="display:flex; gap:0.6rem; flex-wrap:wrap;">
        <a routerLink="/student/courses" class="btn btn-sm btn-outline">My Courses ({{ courses().length }})</a>
        <a routerLink="/student/exams" class="btn btn-sm btn-teal">Available Exams</a>
        <a routerLink="/student/results" class="btn btn-sm btn-primary">My Results</a>
      </div>
    </div>

    <div class="grid-3" style="margin-bottom:1.25rem;">
      <div class="card">
        <div style="color: var(--muted); font-size: 0.85rem;">Enrolled Courses</div>
        <div style="font-size: 2rem; font-weight: 800; color: var(--navy);">{{ courses().length }}</div>
        <a routerLink="/student/courses" style="font-size: 0.85rem; color: var(--teal);">View enrolled courses &rarr;</a>
      </div>
      <div class="card">
        <div style="color: var(--muted); font-size: 0.85rem;">Available &amp; Upcoming Exams</div>
        <div style="font-size: 2rem; font-weight: 800; color: var(--teal);">{{ availableCount() + upcomingCount() }}</div>
        <div style="font-size: 0.8rem; color: var(--muted);">
          {{ availableCount() }} Available &bull; {{ upcomingCount() }} Upcoming
        </div>
      </div>
      <div class="card">
        <div style="color: var(--muted); font-size: 0.85rem;">Completed &amp; Missed Exams</div>
        <div style="font-size: 2rem; font-weight: 800; color: var(--navy);">{{ completedCount() }} <span style="font-size:1rem; font-weight:600; color:#dc2626;">/ {{ missedCount() }} Missed</span></div>
        <a routerLink="/student/results" style="font-size: 0.85rem; color: var(--teal);">View released results &rarr;</a>
      </div>
    </div>

    <div class="card" style="margin-bottom:1.25rem;">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem; margin-bottom:0.85rem;">
        <div>
          <h3 style="margin:0; color: var(--navy);">My Examinations Overview</h3>
          <span style="font-size:0.82rem; color:var(--muted);">Showing upcoming, available, completed, and missed exams for your enrolled courses</span>
        </div>
        <div style="display:flex; gap:0.4rem; flex-wrap:wrap;">
          <button class="btn btn-sm" [class.btn-primary]="filter() === 'ALL'" [class.btn-outline]="filter() !== 'ALL'" (click)="filter.set('ALL')">All ({{ exams().length }})</button>
          <button class="btn btn-sm" [class.btn-primary]="filter() === 'AVAILABLE'" [class.btn-outline]="filter() !== 'AVAILABLE'" (click)="filter.set('AVAILABLE')">Available ({{ availableCount() }})</button>
          <button class="btn btn-sm" [class.btn-primary]="filter() === 'UPCOMING'" [class.btn-outline]="filter() !== 'UPCOMING'" (click)="filter.set('UPCOMING')">Upcoming ({{ upcomingCount() }})</button>
          <button class="btn btn-sm" [class.btn-primary]="filter() === 'COMPLETED'" [class.btn-outline]="filter() !== 'COMPLETED'" (click)="filter.set('COMPLETED')">Completed ({{ completedCount() }})</button>
          <button class="btn btn-sm" [class.btn-primary]="filter() === 'MISSED'" [class.btn-outline]="filter() !== 'MISSED'" (click)="filter.set('MISSED')">Missed ({{ missedCount() }})</button>
        </div>
      </div>

      @if (filteredExams().length === 0) {
        <p style="color: var(--muted); margin:0.5rem 0;">No examinations found in this category.</p>
      } @else {
        <table>
          <thead>
            <tr>
              <th>Course</th>
              <th>Exam Title</th>
              <th>Scheduled Window</th>
              <th>Duration</th>
              <th>Max Marks</th>
              <th>Status / Availability</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            @for (ex of filteredExams(); track ex.examId) {
              <tr>
                <td>
                  <strong>{{ ex.courseCode }}</strong>
                  <div style="font-size:0.8rem; color:var(--muted);">{{ ex.courseName }}</div>
                </td>
                <td><strong>{{ ex.title }}</strong></td>
                <td style="font-size: 0.82rem;">
                  <div>Start: {{ ex.startTime | date:'medium' }}</div>
                  <div style="color: var(--muted);">End: {{ ex.endTime | date:'medium' }}</div>
                </td>
                <td>{{ ex.durationMinutes }} mins</td>
                <td>{{ ex.maxMarks }}</td>
                <td>
                  <span class="badge" [ngClass]="'badge-' + statusOf(ex).toLowerCase()">{{ statusOf(ex) }}</span>
                </td>
                <td>
                  @if (ex.canStart || statusOf(ex) === 'AVAILABLE' || statusOf(ex) === 'IN_PROGRESS') {
                    <a [routerLink]="['/student/exam-runner', ex.examId]" class="btn btn-sm btn-teal">
                      {{ statusOf(ex) === 'IN_PROGRESS' ? 'Resume Exam' : 'Start Exam' }}
                    </a>
                  } @else if (statusOf(ex) === 'COMPLETED') {
                    <a routerLink="/student/results" class="btn btn-sm btn-outline">View Result</a>
                  } @else {
                    <span style="color: var(--muted); font-size: 0.82rem;">
                      {{ statusOf(ex) === 'UPCOMING' ? 'Not Yet Open' : 'Window Closed' }}
                    </span>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </div>

    <div class="card">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.75rem;">
        <h3 style="margin:0; color: var(--navy);">Recently Released Results</h3>
        <a routerLink="/student/results" class="btn btn-sm btn-outline">Full Results History &rarr;</a>
      </div>
      @if (releasedResults().length === 0) {
        <p style="color: var(--muted); margin:0;">No released exam results available yet. Completed exams appear here once your instructor publishes grades.</p>
      } @else {
        <table>
          <thead>
            <tr>
              <th>Course</th>
              <th>Exam Title</th>
              <th>Submitted</th>
              <th>Score</th>
              <th>Percentage</th>
              <th>Outcome</th>
            </tr>
          </thead>
          <tbody>
            @for (r of releasedResults(); track r.attemptId) {
              <tr>
                <td><strong>{{ r.courseCode }}</strong> — {{ r.courseName }}</td>
                <td>{{ r.examTitle }}</td>
                <td style="font-size:0.82rem;">{{ r.submittedAt | date:'short' }}</td>
                <td><strong>{{ r.obtainedMarks }} / {{ r.maxMarks }}</strong></td>
                <td>{{ r.percentage }}%</td>
                <td>
                  <span class="badge" [style.background]="r.isPassed ? '#dcfce7' : '#fee2e2'" [style.color]="r.isPassed ? '#166534' : '#991b1b'">
                    {{ r.resultStatus }}
                  </span>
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
  filter = signal<'ALL' | 'AVAILABLE' | 'UPCOMING' | 'COMPLETED' | 'MISSED'>('ALL');

  ngOnInit() {
    this.api.getMyCourses().subscribe(d => this.courses.set(d));
    this.api.getStudentExams().subscribe(d => this.exams.set(d));
    this.api.getStudentResults().subscribe(d => this.results.set(d));
  }

  statusOf(ex: any): string {
    return (ex.availability || ex.computedStatus || 'UPCOMING').toUpperCase();
  }

  availableCount = computed(() => this.exams().filter(e => ['AVAILABLE', 'IN_PROGRESS'].includes(this.statusOf(e))).length);
  upcomingCount  = computed(() => this.exams().filter(e => this.statusOf(e) === 'UPCOMING').length);
  completedCount = computed(() => this.exams().filter(e => this.statusOf(e) === 'COMPLETED').length);
  missedCount    = computed(() => this.exams().filter(e => ['MISSED', 'CLOSED'].includes(this.statusOf(e))).length);

  filteredExams = computed(() => {
    const f = this.filter();
    if (f === 'ALL') return this.exams();
    if (f === 'AVAILABLE') return this.exams().filter(e => ['AVAILABLE', 'IN_PROGRESS'].includes(this.statusOf(e)));
    if (f === 'MISSED') return this.exams().filter(e => ['MISSED', 'CLOSED'].includes(this.statusOf(e)));
    return this.exams().filter(e => this.statusOf(e) === f);
  });

  releasedResults = computed(() => this.results().filter(r => r.resultsReleased).slice(0, 5));
}
