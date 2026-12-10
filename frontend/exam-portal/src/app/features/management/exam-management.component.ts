import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ExamApiService } from '../../core/services/exam-api.service';

@Component({
  selector: 'app-exam-management',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <h2 style="color: var(--navy);">Examination Creation and Scheduling</h2>
    <div class="card">
      <h3 style="margin-top:0; color:var(--navy);">{{ editingExamId ? 'Edit Examination #' + editingExamId : 'Create New Examination' }}</h3>
      @if (msg()) { <div class="alert alert-success">{{ msg() }}</div> }
      @if (err()) { <div class="alert alert-error">{{ err() }}</div> }
      <form (ngSubmit)="saveExam()">
        <div class="grid-4">
          <div class="form-group">
            <label>Course *</label>
            <select class="form-control" [(ngModel)]="examForm.courseId" name="courseId" required>
              @for (c of courses(); track c.courseId) {
                <option [ngValue]="c.courseId">{{ c.courseCode }} — {{ c.courseName }}</option>
              }
            </select>
          </div>
          <div class="form-group"><label>Exam Title *</label><input class="form-control" [(ngModel)]="examForm.title" name="title" required placeholder="Final Examination" /></div>
          <div class="form-group"><label>Duration (Minutes) *</label><input class="form-control" type="number" min="1" [(ngModel)]="examForm.durationMinutes" name="durationMinutes" required /></div>
          <div class="form-group"><label>Permitted Attempts *</label><input class="form-control" type="number" min="1" max="10" [(ngModel)]="examForm.maxAttempts" name="maxAttempts" required /></div>
        </div>
        <div class="grid-4">
          <div class="form-group"><label>Start Time *</label><input class="form-control" type="datetime-local" [(ngModel)]="examForm.startTime" name="startTime" required /></div>
          <div class="form-group"><label>End Time *</label><input class="form-control" type="datetime-local" [(ngModel)]="examForm.endTime" name="endTime" required /></div>
          <div class="form-group"><label>Max Marks *</label><input class="form-control" type="number" min="1" [(ngModel)]="examForm.maxMarks" name="maxMarks" required /></div>
          <div class="form-group"><label>Passing Mark</label><input class="form-control" type="number" min="0" [(ngModel)]="examForm.passingMark" name="passingMark" /></div>
        </div>
        <div class="form-group"><label>Instructions</label><input class="form-control" [(ngModel)]="examForm.instructions" name="instructions" /></div>
        <div style="display:flex; gap:0.5rem;">
          <button class="btn btn-primary" type="submit">{{ editingExamId ? 'Update Examination' : 'Create Draft Exam' }}</button>
          @if (editingExamId) {
            <button class="btn btn-outline" type="button" (click)="cancelEdit()">Cancel Edit</button>
          }
        </div>
      </form>
    </div>

    <div class="card">
      <h3 style="margin-top:0; color:var(--navy);">Managed Examinations</h3>
      <table>
        <thead><tr><th>Course</th><th>Title</th><th>Window</th><th>Questions</th><th>Marks / Pass</th><th>Attempts</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>
          @for (ex of exams(); track ex.examId) {
            <tr>
              <td><strong>{{ ex.courseCode }}</strong></td>
              <td>{{ ex.title }}</td>
              <td style="font-size:0.82rem;">{{ ex.startTime | date:'short' }} &rarr; {{ ex.endTime | date:'short' }}</td>
              <td>{{ ex.questionCount }}</td>
              <td>{{ ex.maxMarks }} / {{ ex.passingMark ?? 'N/A' }}</td>
              <td>{{ ex.maxAttempts }}</td>
              <td><span class="badge" [ngClass]="'badge-' + ex.status.toLowerCase()">{{ ex.status }}</span></td>
              <td style="white-space:nowrap;">
                <button class="btn btn-sm btn-outline" (click)="editExam(ex)">Edit</button>
                <button class="btn btn-sm btn-outline" style="margin-left:0.35rem;" (click)="openAssign(ex)">Questions</button>
                @if (ex.status !== 'PUBLISHED') {
                  <button class="btn btn-sm btn-teal" style="margin-left:0.35rem;" (click)="setStatus(ex.examId, 'PUBLISHED')">Publish</button>
                }
                @if (ex.status === 'PUBLISHED') {
                  <button class="btn btn-sm btn-outline" style="margin-left:0.35rem;" (click)="setStatus(ex.examId, 'DRAFT')">Unpublish</button>
                  <button class="btn btn-sm btn-danger" style="margin-left:0.35rem;" (click)="setStatus(ex.examId, 'CLOSED')">Close</button>
                }
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>

    @if (selectedExam(); as se) {
      <div class="card" style="border-left: 5px solid var(--navy);">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <h3 style="margin:0; color:var(--navy);">Assign Questions to: {{ se.title }}</h3>
          <button class="btn btn-sm btn-outline" (click)="selectedExam.set(null)">Close</button>
        </div>
        <p style="font-size:0.88rem; color:var(--muted);">Select questions from this course's Question Bank and set their point values.</p>
        @for (q of courseQuestions(); track q.questionId) {
          <div style="display:flex; align-items:center; justify-content:space-between; padding:0.55rem 0; border-bottom:1px solid var(--border);">
            <label style="display:flex; align-items:center; gap:0.6rem; cursor:pointer;">
              <input type="checkbox" [checked]="isAssigned(q.questionId)" (change)="toggleQuestion(q)" />
              <span>{{ q.questionText }} <small style="color:var(--muted);">({{ q.questionType }} &bull; {{ q.difficulty }})</small></span>
            </label>
            <input type="number" class="form-control" style="width:90px;" [disabled]="!isAssigned(q.questionId)" [value]="getAssignedMarks(q.questionId, q.defaultMarks)" (change)="updateMarks(q.questionId, $any($event.target).value)" />
          </div>
        }
        <button class="btn btn-teal" style="margin-top:1rem;" (click)="saveAssignedQuestions()">Save Exam Questions</button>
      </div>
    }
  `
})
export class ExamManagementComponent implements OnInit {
  private api = inject(ExamApiService);
  courses = signal<any[]>([]);
  exams = signal<any[]>([]);
  selectedExam = signal<any>(null);
  courseQuestions = signal<any[]>([]);
  assignedMap = signal<Record<number, number>>({});
  msg = signal('');
  err = signal('');
  editingExamId: number | null = null;
  examForm: any = { courseId: 0, title: '', instructions: 'Answer all questions before time expires.', startTime: '', endTime: '', durationMinutes: 45, maxMarks: 20, passingMark: 10, maxAttempts: 1 };

  ngOnInit() {
    this.api.getMyCourses().subscribe(d => { this.courses.set(d); if (d.length > 0) this.examForm.courseId = d[0].courseId; });
    this.loadExams();
  }
  loadExams() { this.api.getManagedExams().subscribe(d => this.exams.set(d)); }

  private toLocalInput(iso: string): string {
    if (!iso) return '';
    const d = new Date(iso);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  editExam(ex: any) {
    this.editingExamId = ex.examId;
    this.examForm = {
      courseId: ex.courseId,
      title: ex.title,
      instructions: ex.instructions || '',
      startTime: this.toLocalInput(ex.startTime),
      endTime: this.toLocalInput(ex.endTime),
      durationMinutes: ex.durationMinutes,
      maxMarks: ex.maxMarks,
      passingMark: ex.passingMark,
      maxAttempts: ex.maxAttempts || 1
    };
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelEdit() {
    this.editingExamId = null;
    this.examForm.title = '';
    this.examForm.maxAttempts = 1;
  }

  saveExam() {
    this.msg.set(''); this.err.set('');
    const req = this.editingExamId
      ? this.api.updateExam(this.editingExamId, this.examForm)
      : this.api.createExam(this.examForm);
    req.subscribe({
      next: (res) => { this.msg.set(res.message); this.cancelEdit(); this.loadExams(); },
      error: (e) => this.err.set(e.error?.message || 'Failed to save exam.')
    });
  }

  setStatus(examId: number, status: 'DRAFT' | 'PUBLISHED' | 'CLOSED') {
    this.msg.set(''); this.err.set('');
    this.api.updateExamStatus(examId, status).subscribe({
      next: (res) => { this.msg.set(res.message); this.loadExams(); },
      error: (e) => this.err.set(e.error?.message || 'Status update failed.')
    });
  }

  openAssign(ex: any) {
    this.selectedExam.set(ex);
    this.api.getQuestions(ex.courseId).subscribe(qs => this.courseQuestions.set(qs));
    this.api.getExamDetails(ex.examId).subscribe(det => {
      const map: Record<number, number> = {};
      for (const q of det.questions) map[q.questionId] = q.marks;
      this.assignedMap.set(map);
    });
  }
  isAssigned(qId: number) { return this.assignedMap()[qId] !== undefined; }
  getAssignedMarks(qId: number, fallback: number) { return this.assignedMap()[qId] ?? fallback; }
  toggleQuestion(q: any) {
    const copy = { ...this.assignedMap() };
    if (copy[q.questionId] !== undefined) delete copy[q.questionId];
    else copy[q.questionId] = q.defaultMarks;
    this.assignedMap.set(copy);
  }
  updateMarks(qId: number, val: string) { this.assignedMap.update(m => ({ ...m, [qId]: Number(val) })); }
  saveAssignedQuestions() {
    const list = Object.entries(this.assignedMap()).map(([qId, marks], idx) => ({ questionId: Number(qId), questionOrder: idx + 1, marks }));
    this.api.assignExamQuestions(this.selectedExam().examId, list).subscribe({
      next: (res) => { this.msg.set(res.message); this.selectedExam.set(null); this.loadExams(); },
      error: (e) => this.err.set(e.error?.message || 'Failed to assign questions.')
    });
  }
}
