import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ExamApiService } from '../../core/services/exam-api.service';

@Component({
  selector: 'app-student-courses',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem; margin-bottom:1rem;">
      <div>
        <h2 style="color: var(--navy); margin:0;">My Enrolled Courses</h2>
        <p style="color: var(--muted); font-size:0.88rem; margin:0.2rem 0 0;">Showing courses you are actively enrolled in and their scheduled examinations.</p>
      </div>
      <a routerLink="/student/exams" class="btn btn-sm btn-teal">Go to Available Exams &rarr;</a>
    </div>

    @if (courses().length === 0) {
      <div class="card"><p style="color: var(--muted);">You are not enrolled in any courses yet.</p></div>
    } @else {
      <div class="grid-2">
        @for (c of courses(); track c.courseId) {
          <div class="card" style="display:flex; flex-direction:column; justify-content:space-between;">
            <div>
              <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem;">
                <span class="badge badge-in_progress">{{ c.courseCode }}</span>
                <button class="btn btn-sm btn-outline" (click)="toggleDetails(c.courseId)">
                  {{ expandedCourseId() === c.courseId ? 'Hide Details' : 'View Course Details' }}
                </button>
              </div>
              <h3 style="margin: 0.55rem 0 0.25rem; color: var(--navy);">{{ c.courseName }}</h3>
              <p style="font-size: 0.85rem; color: var(--muted); margin-top: 0;">
                Instructor: <strong>{{ c.instructorName }}</strong>
                @if (c.instructorEmail) { <span> ({{ c.instructorEmail }})</span> }
              </p>
              <p style="font-size: 0.9rem; line-height:1.5;">{{ c.description || 'No course description provided.' }}</p>
            </div>

            <div style="border-top: 1px solid var(--border); padding-top: 0.65rem; font-size: 0.85rem;">
              <strong>Associated Examinations ({{ c.exams?.length || 0 }}):</strong>
              @if ((c.exams?.length || 0) === 0) {
                <div style="color: var(--muted); margin-top: 0.3rem;">No published examinations for this course yet.</div>
              } @else {
                @for (ex of c.exams; track ex.examId) {
                  <div style="margin-top: 0.45rem; padding: 0.45rem 0.6rem; background: #f8fafc; border-radius: 6px; border: 1px solid var(--border);">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem;">
                      <strong>{{ ex.title }}</strong>
                      <span class="badge" [ngClass]="'badge-' + (ex.status || 'published').toLowerCase()">{{ ex.status }}</span>
                    </div>
                    <div style="color: var(--muted); font-size: 0.8rem; margin-top: 0.2rem;">
                      Duration: {{ ex.durationMinutes }} min &bull; Max Marks: {{ ex.maxMarks }} &bull; Pass Mark: {{ ex.passingMark }}
                    </div>
                    @if (expandedCourseId() === c.courseId) {
                      <div style="font-size: 0.8rem; color: var(--navy); margin-top: 0.3rem;">
                        Window: {{ ex.startTime | date:'medium' }} &rarr; {{ ex.endTime | date:'medium' }}
                        @if (ex.instructions) {
                          <div style="color: var(--muted); margin-top: 0.15rem;">Instructions: {{ ex.instructions }}</div>
                        }
                      </div>
                    }
                  </div>
                }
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
  expandedCourseId = signal<number | null>(null);

  ngOnInit() {
    this.api.getMyCourses().subscribe(d => this.courses.set(d));
  }

  toggleDetails(courseId: number) {
    this.expandedCourseId.set(this.expandedCourseId() === courseId ? null : courseId);
  }
}
