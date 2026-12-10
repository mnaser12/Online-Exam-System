import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ExamApiService } from '../../core/services/exam-api.service';

@Component({
  selector: 'app-exam-reports',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <h2 style="color: var(--navy);">Results and Performance Reports</h2>
    <div class="card">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem; margin-bottom:0.65rem;">
        <label style="font-weight:700; color:var(--navy); margin:0;">Select Examination to View Report:</label>
        <div style="display:flex; align-items:center; gap:0.5rem;">
          <label style="font-size:0.85rem; font-weight:600; color:var(--muted);">Course:</label>
          <select class="form-control" style="width:auto; padding:0.35rem 0.6rem;" [(ngModel)]="selectedCourseId">
            <option [ngValue]="0">All Courses</option>
            @for (c of courses(); track c.courseId) {
              <option [ngValue]="c.courseId">{{ c.courseCode }} — {{ c.courseName }}</option>
            }
          </select>
        </div>
      </div>
      <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
        @for (ex of filteredExams(); track ex.examId) {
          <button class="btn btn-sm" [ngClass]="report()?.examId === ex.examId ? 'btn-primary' : 'btn-outline'" (click)="loadReport(ex.examId)">
            {{ ex.courseCode }} — {{ ex.title }}
          </button>
        }
      </div>
    </div>

    @if (report(); as r) {
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem;">
          <div>
            <h3 style="margin:0; color:var(--navy);">{{ r.title }} ({{ r.courseCode }} — {{ r.courseName }})</h3>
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
          <thead><tr><th>Student Name</th><th>Student ID</th><th>Attempt</th><th>Submission</th><th>Marks</th><th>Percentage</th><th>Outcome</th><th>Answers</th></tr></thead>
          <tbody>
            @for (s of r.studentScores; track s.attemptId) {
              <tr>
                <td>{{ s.studentName }}</td>
                <td>{{ s.studentNumber }}</td>
                <td>#{{ s.attemptNumber }}</td>
                <td>{{ s.submissionType }} ({{ s.submittedAt | date:'short' }})</td>
                <td><strong>{{ s.obtainedMarks }} / {{ r.maxMarks }}</strong></td>
                <td>{{ s.percentage }}%</td>
                <td><span class="badge" [ngClass]="s.isPassed === 1 ? 'badge-pass' : 'badge-fail'">{{ s.isPassed === 1 ? 'PASS' : 'FAIL' }}</span></td>
                <td><button class="btn btn-sm btn-outline" (click)="inspectAttempt(s.attemptId)">View Answers</button></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }

    @if (attemptDetail(); as ad) {
      <div class="card" style="border-top: 4px solid var(--navy);">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.75rem;">
          <div>
            <h3 style="margin:0; color:var(--navy);">{{ ad.studentName }} ({{ ad.studentNumber }}) — Submitted Answers</h3>
            <div style="font-size:0.85rem; color:var(--muted);">{{ ad.courseCode }} — {{ ad.examTitle }} &bull; Score: {{ ad.obtainedMarks }} / {{ ad.maxMarks }} ({{ ad.percentage }}%)</div>
          </div>
          <button class="btn btn-sm btn-outline" (click)="attemptDetail.set(null)">Close</button>
        </div>
        @for (q of ad.questions; track q.questionOrder) {
          <div style="padding:0.75rem; border:1px solid var(--border); border-radius:6px; margin-bottom:0.55rem;"
               [style.borderLeft]="'4px solid ' + (q.isCorrect ? '#16a34a' : '#dc2626')">
            <div style="display:flex; justify-content:space-between; font-weight:600;">
              <span>Q{{ q.questionOrder }}. {{ q.questionText }}</span>
              <span>{{ q.marksAwarded }} / {{ q.maxMarks }} pts</span>
            </div>
            <div style="font-size:0.86rem; margin-top:0.3rem;">
              Student Answer: <strong>{{ q.selectedOption || 'Unanswered' }}</strong> &bull;
              Correct Answer: <strong style="color:#166534;">{{ q.correctOption }}</strong>
            </div>
          </div>
        }
      </div>
    }
  `
})
export class ExamReportsComponent implements OnInit {
  private api = inject(ExamApiService);
  courses = signal<any[]>([]);
  exams = signal<any[]>([]);
  report = signal<any>(null);
  attemptDetail = signal<any>(null);
  selectedCourseId = 0;

  filteredExams = computed(() => {
    const cid = Number(this.selectedCourseId);
    if (!cid) return this.exams();
    return this.exams().filter(e => e.courseId === cid);
  });

  ngOnInit() {
    this.api.getMyCourses().subscribe(d => this.courses.set(d));
    this.api.getManagedExams().subscribe(d => { this.exams.set(d); if (d.length > 0) this.loadReport(d[0].examId); });
  }
  loadReport(examId: number) { this.attemptDetail.set(null); this.api.getExamReport(examId).subscribe(d => this.report.set(d)); }
  toggleRelease(r: any) { this.api.toggleResultRelease(r.examId, !r.resultsReleased).subscribe(() => this.loadReport(r.examId)); }
  inspectAttempt(attemptId: number) { this.api.getManagementAttemptDetails(attemptId).subscribe(d => this.attemptDetail.set(d)); }
}
