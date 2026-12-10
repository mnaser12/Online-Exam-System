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
    <div style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:0.75rem; margin-bottom:1rem;">
      <div>
        <h1 style="color: var(--navy); margin:0 0 0.25rem;">Academic Management Portal</h1>
        <p style="color: var(--muted); margin:0;">
          Logged in as <strong>{{ auth.currentUser()?.fullName }}</strong> ({{ auth.currentUser()?.role }}) &bull; Scoped to your authorized courses &amp; examinations
        </p>
      </div>
      <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
        <a routerLink="/manage/questions" class="btn btn-sm btn-primary">Question Bank</a>
        <a routerLink="/manage/exams" class="btn btn-sm btn-teal">Exam Management</a>
        <a routerLink="/manage/users" class="btn btn-sm btn-outline">Student Management</a>
        <a routerLink="/manage/reports" class="btn btn-sm btn-outline">Results &amp; Reports</a>
      </div>
    </div>

    @if (error()) {
      <div class="alert alert-error">{{ error() }}</div>
    }

    <div class="grid-4" style="margin-bottom: 1rem;">
      <div class="card" style="border-top: 4px solid var(--navy);">
        <div style="color:var(--muted); font-size:0.82rem;">ASSIGNED COURSES</div>
        <div style="font-size:1.9rem; font-weight:800; color:var(--navy);">{{ stats()?.assignedCoursesCount ?? 0 }}</div>
      </div>
      <div class="card" style="border-top: 4px solid var(--teal);">
        <div style="color:var(--muted); font-size:0.82rem;">TOTAL EXAMINATIONS</div>
        <div style="font-size:1.9rem; font-weight:800; color:var(--teal);">{{ stats()?.totalExamsCount ?? 0 }}</div>
        <div style="font-size:0.78rem; color:var(--muted);">{{ stats()?.publishedExamsCount ?? 0 }} Published</div>
      </div>
      <div class="card" style="border-top: 4px solid #2563eb;">
        <div style="color:var(--muted); font-size:0.82rem;">ENROLLED STUDENTS</div>
        <div style="font-size:1.9rem; font-weight:800; color:#1d4ed8;">{{ stats()?.enrolledStudentsCount ?? 0 }}</div>
      </div>
      <div class="card" style="border-top: 4px solid #16a34a;">
        <div style="color:var(--muted); font-size:0.82rem;">SUBMITTED ATTEMPTS</div>
        <div style="font-size:1.9rem; font-weight:800; color:#166534;">{{ stats()?.submittedAttemptsCount ?? 0 }}</div>
      </div>
    </div>

    <div class="grid-3" style="margin-bottom: 1rem;">
      <div class="card" style="border-left: 4px solid var(--navy);">
        <div style="color:var(--muted); font-size:0.82rem;">AVERAGE MARKS</div>
        <div style="font-size:1.6rem; font-weight:800; color:var(--navy);">{{ stats()?.averageMarks ?? 0 }}</div>
        <div style="font-size:0.78rem; color:var(--muted);">Across completed attempts</div>
      </div>
      <div class="card" style="border-left: 4px solid var(--teal);">
        <div style="color:var(--muted); font-size:0.82rem;">AVERAGE SCORE (%)</div>
        <div style="font-size:1.6rem; font-weight:800; color:var(--teal);">{{ stats()?.averagePercentage ?? 0 }}%</div>
        <div style="font-size:0.78rem; color:var(--muted);">Mean percentage achieved</div>
      </div>
      <div class="card" style="border-left: 4px solid #16a34a;">
        <div style="color:var(--muted); font-size:0.82rem;">OVERALL PASS RATE</div>
        <div style="font-size:1.6rem; font-weight:800; color:#166534;">{{ stats()?.passRate ?? 0 }}%</div>
        <div style="font-size:0.78rem; color:var(--muted);">Attempts meeting passing mark</div>
      </div>
    </div>

    <div class="grid-2" style="margin-bottom: 1rem;">
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.75rem;">
          <h3 style="margin:0; color:var(--navy);">Upcoming Examinations</h3>
          <a routerLink="/manage/exams" class="btn btn-sm btn-outline">Manage Exams</a>
        </div>
        @if ((stats()?.upcomingExams?.length ?? 0) === 0) {
          <p style="color:var(--muted); font-size:0.9rem; margin:0;">No upcoming scheduled examinations.</p>
        } @else {
          <table>
            <thead>
              <tr><th>Course</th><th>Title</th><th>Starts</th><th>Status</th></tr>
            </thead>
            <tbody>
              @for (ex of stats().upcomingExams; track ex.examId) {
                <tr>
                  <td><strong>{{ ex.courseCode }}</strong></td>
                  <td>{{ ex.title }}</td>
                  <td style="font-size:0.82rem;">{{ ex.startTime | date:'short' }}</td>
                  <td><span class="badge" [ngClass]="'badge-' + ex.status.toLowerCase()">{{ ex.status }}</span></td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>

      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.75rem;">
          <h3 style="margin:0; color:var(--navy);">Recent Student Submissions</h3>
          <a routerLink="/manage/reports" class="btn btn-sm btn-outline">Full Reports</a>
        </div>
        @if ((stats()?.recentSubmissions?.length ?? 0) === 0) {
          <p style="color:var(--muted); font-size:0.9rem; margin:0;">No student submissions recorded yet.</p>
        } @else {
          <table>
            <thead>
              <tr><th>Student</th><th>Exam</th><th>Score</th><th>Result</th></tr>
            </thead>
            <tbody>
              @for (sub of stats().recentSubmissions; track sub.attemptId) {
                <tr>
                  <td>
                    <strong>{{ sub.studentName }}</strong>
                    <div style="font-size:0.76rem; color:var(--muted);">{{ sub.submittedAt | date:'short' }}</div>
                  </td>
                  <td>{{ sub.courseCode }} — {{ sub.examTitle }}</td>
                  <td><strong>{{ sub.obtainedMarks }} / {{ sub.maxMarks }}</strong></td>
                  <td>
                    @if (sub.isPassed === 1) {
                      <span class="badge badge-pass">PASS</span>
                    } @else if (sub.isPassed === 0) {
                      <span class="badge badge-fail">FAIL</span>
                    } @else {
                      <span class="badge badge-completed">GRADED</span>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>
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
  stats = signal<any>(null);
  error = signal('');

  ngOnInit() {
    this.api.getManagementDashboard().subscribe({
      next: (d) => this.stats.set(d),
      error: (err) => this.error.set(err.error?.message || 'Unable to load dashboard metrics.')
    });
  }
}
