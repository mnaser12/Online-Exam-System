import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ExamApiService } from '../../core/services/exam-api.service';

@Component({
  selector: 'app-student-exams',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:0.75rem; margin-bottom:1rem;">
      <div>
        <h2 style="color: var(--navy); margin:0;">Available and Scheduled Examinations</h2>
        <p style="color: var(--muted); font-size:0.88rem; margin:0.2rem 0 0;">
          Examinations assigned to your enrolled courses. You can start or resume an exam only during its scheduled window.
        </p>
      </div>
      <div style="display:flex; gap:0.4rem; flex-wrap:wrap;">
        <button class="btn btn-sm" [class.btn-primary]="filter() === 'ALL'" [class.btn-outline]="filter() !== 'ALL'" (click)="filter.set('ALL')">All ({{ exams().length }})</button>
        <button class="btn btn-sm" [class.btn-primary]="filter() === 'AVAILABLE'" [class.btn-outline]="filter() !== 'AVAILABLE'" (click)="filter.set('AVAILABLE')">Available ({{ availableCount() }})</button>
        <button class="btn btn-sm" [class.btn-primary]="filter() === 'IN_PROGRESS'" [class.btn-outline]="filter() !== 'IN_PROGRESS'" (click)="filter.set('IN_PROGRESS')">In Progress ({{ inProgressCount() }})</button>
        <button class="btn btn-sm" [class.btn-primary]="filter() === 'UPCOMING'" [class.btn-outline]="filter() !== 'UPCOMING'" (click)="filter.set('UPCOMING')">Upcoming ({{ upcomingCount() }})</button>
        <button class="btn btn-sm" [class.btn-primary]="filter() === 'COMPLETED'" [class.btn-outline]="filter() !== 'COMPLETED'" (click)="filter.set('COMPLETED')">Completed ({{ completedCount() }})</button>
        <button class="btn btn-sm" [class.btn-primary]="filter() === 'CLOSED'" [class.btn-outline]="filter() !== 'CLOSED'" (click)="filter.set('CLOSED')">Closed ({{ closedCount() }})</button>
      </div>
    </div>

    @if (!loading() && exams().length > 0 && openExamsCount() === 0 && filter() === 'ALL') {
      <div class="card" style="margin-bottom:1rem; border-left:4px solid #f59e0b; background:#fffbeb;">
        <strong>No examinations are currently open to start.</strong>
        <span style="color: var(--muted); font-size:0.88rem; margin-left:0.4rem;">Check the scheduled start and end times below for upcoming or closed exams.</span>
      </div>
    }

    <div class="card">
      @if (loading()) {
        <p style="color: var(--muted); margin:0;">Loading assigned examinations...</p>
      } @else if (exams().length === 0) {
        <div style="text-align:center; padding:1.5rem 1rem;">
          <h3 style="color: var(--navy); margin-top:0;">No Examinations Available</h3>
          <p style="color: var(--muted); margin-bottom:1rem;">There are currently no examinations assigned to your enrolled courses.</p>
          <a routerLink="/student/courses" class="btn btn-sm btn-outline">View My Enrolled Courses</a>
        </div>
      } @else if (filteredExams().length === 0) {
        <p style="color: var(--muted); margin:0;">No examinations match the selected status filter.</p>
      } @else {
        <table>
          <thead>
            <tr>
              <th>Course</th>
              <th>Exam Title</th>
              <th>Start Time</th>
              <th>End Time</th>
              <th>Duration</th>
              <th>Total Marks</th>
              <th>Attempts</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            @for (ex of filteredExams(); track ex.examId) {
              <tr>
                <td>
                  <strong>{{ ex.courseCode }}</strong>
                  @if (ex.courseName) {
                    <div style="font-size:0.8rem; color:var(--muted);">{{ ex.courseName }}</div>
                  }
                </td>
                <td><strong>{{ ex.title }}</strong></td>
                <td style="font-size: 0.82rem;">{{ ex.startTime | date:'medium' }}</td>
                <td style="font-size: 0.82rem;">{{ ex.endTime | date:'medium' }}</td>
                <td>{{ ex.durationMinutes }} min</td>
                <td>{{ ex.maxMarks }}</td>
                <td>{{ ex.attemptsUsed }} / {{ ex.maxAttempts }}</td>
                <td>
                  <span class="badge" [ngClass]="'badge-' + badgeKey(ex)">{{ displayStatus(ex) }}</span>
                </td>
                <td>
                  @if (canLaunch(ex)) {
                    <a [routerLink]="['/student/exam-runner', ex.examId]" class="btn btn-sm btn-teal">
                      {{ rawStatus(ex) === 'IN_PROGRESS' ? 'Resume Exam' : 'Start Exam' }}
                    </a>
                  } @else if (rawStatus(ex) === 'COMPLETED') {
                    <a routerLink="/student/results" class="btn btn-sm btn-outline">View Result</a>
                  } @else {
                    <span style="color: var(--muted); font-size: 0.83rem;">
                      {{ rawStatus(ex) === 'UPCOMING' ? 'Opens at Start Time' : 'Closed' }}
                    </span>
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
export class StudentExamsComponent implements OnInit {
  private api = inject(ExamApiService);
  exams = signal<any[]>([]);
  loading = signal(true);
  filter = signal<'ALL' | 'AVAILABLE' | 'IN_PROGRESS' | 'UPCOMING' | 'COMPLETED' | 'CLOSED'>('ALL');

  ngOnInit() {
    this.api.getStudentExams().subscribe({
      next: (d) => { this.exams.set(d); this.loading.set(false); },
      error: () => { this.loading.set(false); }
    });
  }

  rawStatus(ex: any): string {
    return (ex.availability || ex.computedStatus || 'UPCOMING').toUpperCase();
  }

  displayStatus(ex: any): string {
    const s = this.rawStatus(ex);
    if (s === 'IN_PROGRESS') return 'In Progress';
    if (s === 'AVAILABLE') return 'Available';
    if (s === 'UPCOMING') return 'Upcoming';
    if (s === 'COMPLETED') return 'Completed';
    if (s === 'MISSED' || s === 'CLOSED') return 'Closed';
    return s;
  }

  badgeKey(ex: any): string {
    const s = this.rawStatus(ex);
    return s === 'MISSED' ? 'closed' : s.toLowerCase();
  }

  canLaunch(ex: any): boolean {
    const s = this.rawStatus(ex);
    return s === 'AVAILABLE' || s === 'IN_PROGRESS';
  }

  availableCount  = computed(() => this.exams().filter(e => this.rawStatus(e) === 'AVAILABLE').length);
  inProgressCount = computed(() => this.exams().filter(e => this.rawStatus(e) === 'IN_PROGRESS').length);
  upcomingCount   = computed(() => this.exams().filter(e => this.rawStatus(e) === 'UPCOMING').length);
  completedCount  = computed(() => this.exams().filter(e => this.rawStatus(e) === 'COMPLETED').length);
  closedCount     = computed(() => this.exams().filter(e => ['CLOSED', 'MISSED'].includes(this.rawStatus(e))).length);
  openExamsCount  = computed(() => this.availableCount() + this.inProgressCount());

  filteredExams = computed(() => {
    const f = this.filter();
    if (f === 'ALL') return this.exams();
    if (f === 'CLOSED') return this.exams().filter(e => ['CLOSED', 'MISSED'].includes(this.rawStatus(e)));
    return this.exams().filter(e => this.rawStatus(e) === f);
  });
}
