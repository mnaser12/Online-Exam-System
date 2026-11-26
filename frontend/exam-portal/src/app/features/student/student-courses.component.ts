import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ExamApiService } from '../../core/services/exam-api.service';

@Component({
  selector: 'app-student-courses',
  standalone: true,
  imports: [CommonModule],
  template: `
    <h2 style="color: var(--navy);">My Enrolled Courses</h2>
    @if (courses().length === 0) {
      <div class="card"><p style="color: var(--muted);">You are not enrolled in any courses yet.</p></div>
    } @else {
      <div class="grid-2">
        @for (c of courses(); track c.courseId) {
          <div class="card">
            <span class="badge badge-in_progress">{{ c.courseCode }}</span>
            <h3 style="margin: 0.5rem 0 0.25rem; color: var(--navy);">{{ c.courseName }}</h3>
            <p style="font-size: 0.85rem; color: var(--muted); margin-top: 0;">Instructor: {{ c.instructorName }}</p>
            <p style="font-size: 0.9rem;">{{ c.description }}</p>
            <div style="border-top: 1px solid var(--border); padding-top: 0.65rem; font-size: 0.85rem;">
              <strong>Scheduled Exams ({{ c.exams?.length || 0 }}):</strong>
              @for (ex of c.exams; track ex.examId) {
                <div style="margin-top: 0.3rem;">• {{ ex.title }} ({{ ex.durationMinutes }} min, {{ ex.maxMarks }} pts)</div>
              }
            </div>
          </div>
        }
      </div>
    }
  `
})
export class StudentCoursesComponent implements OnInit {
  private api = inject(ExamApiService);
  courses = signal<any[]>([]);
  ngOnInit() { this.api.getMyCourses().subscribe(d => this.courses.set(d)); }
}
