import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ExamApiService } from '../../core/services/exam-api.service';

@Component({
  selector: 'app-student-results',
  standalone: true,
  imports: [CommonModule],
  template: `
    <h2 style="color: var(--navy);">My Examination Results</h2>
    <div class="card">
      @if (results().length === 0) {
        <p style="color: var(--muted);">No completed examinations found.</p>
      } @else {
        <table>
          <thead><tr><th>Course</th><th>Examination</th><th>Submitted</th><th>Score</th><th>Percentage</th><th>Status</th><th>Review</th></tr></thead>
          <tbody>
            @for (r of results(); track r.attemptId) {
              <tr>
                <td><strong>{{ r.courseCode }}</strong></td>
                <td>{{ r.examTitle }}</td>
                <td style="font-size:0.84rem;">{{ r.submittedAt | date:'medium' }}</td>
                <td>{{ r.resultsReleased ? (r.obtainedMarks + ' / ' + r.maxMarks) : 'Pending Release' }}</td>
                <td>{{ r.resultsReleased ? (r.percentage + '%') : '—' }}</td>
                <td><span class="badge" [ngClass]="'badge-' + r.resultStatus.toLowerCase()">{{ r.resultStatus }}</span></td>
                <td>
                  @if (r.resultsReleased) {
                    <button class="btn btn-sm btn-outline" (click)="viewBreakdown(r.attemptId)">Breakdown</button>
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
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <h3 style="margin:0; color:var(--navy);">{{ b.examTitle }} — Answer Breakdown</h3>
          <button class="btn btn-sm btn-outline" (click)="breakdown.set(null)">Close</button>
        </div>
        <p><strong>Total Score:</strong> {{ b.obtainedMarks }} / {{ b.maxMarks }} ({{ b.percentage }}%)</p>
        @for (q of b.questions; track q.questionOrder) {
          <div style="padding:0.75rem; border:1px solid var(--border); border-radius:6px; margin-bottom:0.6rem;">
            <div style="font-weight:600;">Q{{ q.questionOrder }}. {{ q.questionText }}</div>
            <div style="font-size:0.88rem; margin-top:0.35rem;">
              Your Answer: <strong>{{ q.selectedOption || 'Unanswered' }}</strong> |
              Correct Answer: <strong>{{ q.correctOption }}</strong> |
              Marks: <strong>{{ q.marksAwarded }} / {{ q.maxMarks }}</strong>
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
  ngOnInit() { this.api.getStudentResults().subscribe(d => this.results.set(d)); }
  viewBreakdown(attemptId: number) { this.api.getAttemptBreakdown(attemptId).subscribe(d => this.breakdown.set(d)); }
}
