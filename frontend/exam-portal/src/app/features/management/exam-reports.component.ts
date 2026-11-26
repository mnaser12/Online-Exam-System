import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ExamApiService } from '../../core/services/exam-api.service';

@Component({
  selector: 'app-exam-reports',
  standalone: true,
  imports: [CommonModule],
  template: `
    <h2 style="color: var(--navy);">Results and Performance Reports</h2>
    <div class="card">
      <label style="font-weight:700; color:var(--navy);">Select Examination to View Report:</label>
      <div style="display:flex; gap:0.5rem; flex-wrap:wrap; margin-top:0.5rem;">
        @for (ex of exams(); track ex.examId) {
          <button class="btn btn-sm" [ngClass]="report()?.examId === ex.examId ? 'btn-primary' : 'btn-outline'" (click)="loadReport(ex.examId)">
            {{ ex.courseCode }} • {{ ex.title }}
          </button>
        }
      </div>
    </div>
    @if (report(); as r) {
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem;">
          <div>
            <h3 style="margin:0; color:var(--navy);">{{ r.title }} ({{ r.courseCode }})</h3>
            <div style="font-size:0.85rem; color:var(--muted);">Max Marks: {{ r.maxMarks }} | Passing Mark: {{ r.passingMark ?? 'N/A' }}</div>
          </div>
          <button class="btn" [ngClass]="r.resultsReleased ? 'btn-outline' : 'btn-teal'" (click)="toggleRelease(r)">
            {{ r.resultsReleased ? 'Hide Results from Students' : 'Release Results to Students' }}
          </button>
        </div>
        <div class="grid-4" style="margin-top:1rem;">
          <div class="card" style="margin:0; background:#F8FAFC;"><div style="font-size:0.8rem; color:var(--muted);">Submissions</div><div style="font-size:1.5rem; font-weight:800;">{{ r.summary.totalSubmissions }}</div></div>
          <div class="card" style="margin:0; background:#F8FAFC;"><div style="font-size:0.8rem; color:var(--muted);">Average Marks</div><div style="font-size:1.5rem; font-weight:800;">{{ r.summary.averageMarks }} / {{ r.maxMarks }}</div></div>
          <div class="card" style="margin:0; background:#F8FAFC;"><div style="font-size:0.8rem; color:var(--muted);">Average %</div><div style="font-size:1.5rem; font-weight:800;">{{ r.summary.averagePercentage }}%</div></div>
          <div class="card" style="margin:0; background:#F8FAFC;"><div style="font-size:0.8rem; color:var(--muted);">Pass Rate</div><div style="font-size:1.5rem; font-weight:800; color:var(--teal);">{{ r.summary.passRate }}%</div></div>
        </div>
        <table style="margin-top:1rem;">
          <thead><tr><th>Student Name</th><th>Student ID</th><th>Submission</th><th>Marks</th><th>Percentage</th><th>Outcome</th></tr></thead>
          <tbody>
            @for (s of r.studentScores; track s.attemptId) {
              <tr>
                <td>{{ s.studentName }}</td>
                <td>{{ s.studentNumber }}</td>
                <td>{{ s.submissionType }} ({{ s.submittedAt | date:'short' }})</td>
                <td><strong>{{ s.obtainedMarks }} / {{ r.maxMarks }}</strong></td>
                <td>{{ s.percentage }}%</td>
                <td><span class="badge" [ngClass]="s.isPassed === 1 ? 'badge-pass' : 'badge-fail'">{{ s.isPassed === 1 ? 'PASS' : 'FAIL' }}</span></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `
})
export class ExamReportsComponent implements OnInit {
  private api = inject(ExamApiService);
  exams = signal<any[]>([]);
  report = signal<any>(null);
  ngOnInit() {
    this.api.getManagedExams().subscribe(d => { this.exams.set(d); if (d.length > 0) this.loadReport(d[0].examId); });
  }
  loadReport(examId: number) { this.api.getExamReport(examId).subscribe(d => this.report.set(d)); }
  toggleRelease(r: any) { this.api.toggleResultRelease(r.examId, !r.resultsReleased).subscribe(() => this.loadReport(r.examId)); }
}
