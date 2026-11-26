import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ExamApiService } from '../../core/services/exam-api.service';

@Component({
  selector: 'app-student-exams',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <h2 style="color: var(--navy);">Available and Scheduled Examinations</h2>
    <div class="card">
      <table>
        <thead><tr><th>Course</th><th>Title</th><th>Window</th><th>Duration</th><th>Max Marks</th><th>Attempts</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>
          @for (ex of exams(); track ex.examId) {
            <tr>
              <td><strong>{{ ex.courseCode }}</strong></td>
              <td>{{ ex.title }}</td>
              <td style="font-size: 0.82rem;">{{ ex.startTime | date:'short' }} &rarr; {{ ex.endTime | date:'short' }}</td>
              <td>{{ ex.durationMinutes }} min</td>
              <td>{{ ex.maxMarks }}</td>
              <td>{{ ex.attemptsUsed }} / {{ ex.maxAttempts }}</td>
              <td><span class="badge" [ngClass]="'badge-' + ex.computedStatus.toLowerCase()">{{ ex.computedStatus }}</span></td>
              <td>
                @if (ex.canStart) {
                  <a [routerLink]="['/student/exam-runner', ex.examId]" class="btn btn-sm btn-teal">
                    {{ ex.computedStatus === 'IN_PROGRESS' ? 'Resume' : 'Start Exam' }}
                  </a>
                } @else {
                  <span style="color: var(--muted); font-size: 0.83rem;">Not Available</span>
                }
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `
})
export class StudentExamsComponent implements OnInit {
  private api = inject(ExamApiService);
  exams = signal<any[]>([]);
  ngOnInit() { this.api.getStudentExams().subscribe(d => this.exams.set(d)); }
}
