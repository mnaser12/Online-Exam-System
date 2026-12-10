import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ExamApiService } from '../../core/services/exam-api.service';

@Component({
  selector: 'app-student-results',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:0.75rem; margin-bottom:1rem;">
      <div>
        <h2 style="color: var(--navy); margin:0;">My Examination Results &amp; History</h2>
        <p style="color: var(--muted); font-size:0.88rem; margin:0.2rem 0 0;">
          View your submitted examination history, released scores, pass/fail outcomes, and question-level answer feedback.
        </p>
      </div>
      <div style="display:flex; gap:0.4rem; flex-wrap:wrap;">
        <button class="btn btn-sm" [class.btn-primary]="filter() === 'ALL'" [class.btn-outline]="filter() !== 'ALL'" (click)="filter.set('ALL')">All History ({{ results().length }})</button>
        <button class="btn btn-sm" [class.btn-primary]="filter() === 'RELEASED'" [class.btn-outline]="filter() !== 'RELEASED'" (click)="filter.set('RELEASED')">Released ({{ releasedCount() }})</button>
        <button class="btn btn-sm" [class.btn-primary]="filter() === 'PENDING'" [class.btn-outline]="filter() !== 'PENDING'" (click)="filter.set('PENDING')">Pending Release ({{ pendingCount() }})</button>
      </div>
    </div>

    <div class="grid-3" style="margin-bottom: 1rem;">
      <div class="card" style="border-left:4px solid var(--navy);">
        <div style="font-size:0.78rem; color:var(--muted);">COMPLETED ATTEMPTS</div>
        <div style="font-size:1.5rem; font-weight:800; color:var(--navy);">{{ results().length }}</div>
      </div>
      <div class="card" style="border-left:4px solid var(--teal);">
        <div style="font-size:0.78rem; color:var(--muted);">RELEASED RESULTS</div>
        <div style="font-size:1.5rem; font-weight:800; color:var(--teal);">{{ releasedCount() }}</div>
      </div>
      <div class="card" style="border-left:4px solid #16a34a;">
        <div style="font-size:0.78rem; color:var(--muted);">PASSED EXAMINATIONS</div>
        <div style="font-size:1.5rem; font-weight:800; color:#166534;">{{ passedCount() }}</div>
      </div>
    </div>

    @if (error()) {
      <div class="alert alert-error">{{ error() }}</div>
    }

    <div class="card">
      @if (loading()) {
        <p style="color: var(--muted); margin:0;">Loading examination results...</p>
      } @else if (results().length === 0) {
        <div style="text-align:center; padding:1.5rem 1rem;">
          <h3 style="color: var(--navy); margin-top:0;">No Completed Examinations Yet</h3>
          <p style="color: var(--muted); margin-bottom:1rem;">Your submitted examinations and released scores will appear here.</p>
          <a routerLink="/student/exams" class="btn btn-sm btn-teal">View Available Exams</a>
        </div>
      } @else if (filteredResults().length === 0) {
        <p style="color: var(--muted); margin:0;">No examination records match the selected filter.</p>
      } @else {
        <table>
          <thead>
            <tr>
              <th>Course</th>
              <th>Examination</th>
              <th>Attempt</th>
              <th>Submitted</th>
              <th>Score</th>
              <th>Percentage</th>
              <th>Outcome</th>
              <th>Feedback</th>
            </tr>
          </thead>
          <tbody>
            @for (r of filteredResults(); track r.attemptId) {
              <tr>
                <td>
                  <strong>{{ r.courseCode }}</strong>
                  @if (r.courseName) {
                    <div style="font-size:0.8rem; color:var(--muted);">{{ r.courseName }}</div>
                  }
                </td>
                <td><strong>{{ r.examTitle }}</strong></td>
                <td>#{{ r.attemptNumber || 1 }}</td>
                <td style="font-size:0.84rem;">
                  {{ r.submittedAt | date:'medium' }}
                  @if (r.submissionType) {
                    <div style="font-size:0.76rem; color:var(--muted);">{{ r.submissionType }}</div>
                  }
                </td>
                <td>
                  @if (r.resultsReleased) {
                    <strong>{{ r.obtainedMarks }} / {{ r.maxMarks }}</strong>
                  } @else {
                    <span style="color:var(--muted);">Hidden until released</span>
                  }
                </td>
                <td>{{ r.resultsReleased ? (r.percentage + '%') : '—' }}</td>
                <td>
                  <span class="badge" [ngClass]="statusBadgeClass(r.resultStatus)">
                    {{ formatResultStatus(r.resultStatus) }}
                  </span>
                </td>
                <td>
                  @if (r.resultsReleased) {
                    <button class="btn btn-sm btn-outline" (click)="viewBreakdown(r.attemptId)">View Breakdown</button>
                  } @else {
                    <span style="color:var(--muted); font-size:0.82rem;">Awaiting Instructor</span>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </div>

    @if (breakdown(); as b) {
      <div class="card" style="border-top: 4px solid var(--teal);">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.75rem;">
          <div>
            <h3 style="margin:0; color:var(--navy);">{{ b.examTitle }} — Question-Level Feedback</h3>
            <p style="margin:0.25rem 0 0; font-size:0.9rem;">
              <strong>Score:</strong> {{ b.obtainedMarks }} / {{ b.maxMarks }} ({{ b.percentage }}%)
              @if (b.isPassed === 1 || b.isPassed === true) {
                <span class="badge badge-pass" style="margin-left:0.5rem;">PASS</span>
              } @else if (b.isPassed === 0 || b.isPassed === false) {
                <span class="badge badge-fail" style="margin-left:0.5rem;">FAIL</span>
              }
            </p>
          </div>
          <button class="btn btn-sm btn-outline" (click)="breakdown.set(null)">Close Breakdown</button>
        </div>

        @for (q of b.questions; track q.questionOrder) {
          <div style="padding:0.85rem; border:1px solid var(--border); border-radius:8px; margin-bottom:0.65rem;"
               [style.borderLeft]="'4px solid ' + (q.isCorrect ? '#16a34a' : '#dc2626')">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; margin-bottom:0.35rem;">
              <span style="font-weight:700; color:var(--navy);">Q{{ q.questionOrder }}. {{ q.questionText }}</span>
              <span class="badge" [ngClass]="q.isCorrect ? 'badge-pass' : 'badge-fail'">
                {{ q.isCorrect ? 'Correct' : 'Incorrect' }} ({{ q.marksAwarded }} / {{ q.maxMarks }} pts)
              </span>
            </div>
            <div style="font-size:0.88rem; color:var(--navy); display:flex; flex-direction:column; gap:0.2rem;">
              <div>
                <span style="color:var(--muted);">Your Answer:</span>
                <strong>{{ formatOptionLabel(q, q.selectedOption) }}</strong>
              </div>
              <div>
                <span style="color:var(--muted);">Correct Answer:</span>
                <strong style="color:#166534;">{{ formatOptionLabel(q, q.correctOption) }}</strong>
              </div>
            </div>
          </div>
        }
      </div>
    }
  `
})
export class StudentResultsComponent implements OnInit {
  private api = inject(ExamApiService);
  results = signal<any[]>([]);
  breakdown = signal<any>(null);
  loading = signal(true);
  error = signal('');
  filter = signal<'ALL' | 'RELEASED' | 'PENDING'>('ALL');

  releasedCount = computed(() => this.results().filter(r => r.resultsReleased).length);
  pendingCount  = computed(() => this.results().filter(r => !r.resultsReleased).length);
  passedCount   = computed(() => this.results().filter(r => r.resultsReleased && r.resultStatus === 'PASS').length);

  filteredResults = computed(() => {
    const f = this.filter();
    if (f === 'RELEASED') return this.results().filter(r => r.resultsReleased);
    if (f === 'PENDING') return this.results().filter(r => !r.resultsReleased);
    return this.results();
  });

  ngOnInit() {
    this.api.getStudentResults().subscribe({
      next: (d) => { this.results.set(d); this.loading.set(false); },
      error: (err) => { this.loading.set(false); this.error.set(err.error?.message || 'Unable to load results.'); }
    });
  }

  viewBreakdown(attemptId: number) {
    this.error.set('');
    this.api.getAttemptBreakdown(attemptId).subscribe({
      next: (d) => this.breakdown.set(d),
      error: (err) => this.error.set(err.error?.message || 'Unable to load answer breakdown.')
    });
  }

  formatResultStatus(status: string): string {
    if (status === 'PENDING_RELEASE') return 'Pending Release';
    if (status === 'PASS') return 'Pass';
    if (status === 'FAIL') return 'Fail';
    if (status === 'GRADED') return 'Graded';
    return status;
  }

  statusBadgeClass(status: string): string {
    if (status === 'PASS') return 'badge-pass';
    if (status === 'FAIL') return 'badge-fail';
    if (status === 'PENDING_RELEASE') return 'badge-upcoming';
    return 'badge-completed';
  }

  formatOptionLabel(q: any, key: string | null | undefined): string {
    if (!key) return 'Unanswered';
    const upper = key.toUpperCase();
    if (upper === 'TRUE') return `TRUE (${q.optionA || 'True'})`;
    if (upper === 'FALSE') return `FALSE (${q.optionB || 'False'})`;
    if (upper === 'A' && q.optionA) return `A. ${q.optionA}`;
    if (upper === 'B' && q.optionB) return `B. ${q.optionB}`;
    if (upper === 'C' && q.optionC) return `C. ${q.optionC}`;
    if (upper === 'D' && q.optionD) return `D. ${q.optionD}`;
    return upper;
  }
}
