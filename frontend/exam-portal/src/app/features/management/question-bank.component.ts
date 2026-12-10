import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ExamApiService } from '../../core/services/exam-api.service';

@Component({
  selector: 'app-question-bank',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <h2 style="color: var(--navy);">Question Bank Management</h2>
    <div class="card">
      <h3 style="margin-top:0; color:var(--navy);">{{ editingId ? 'Edit Question #' + editingId : 'Add New Question' }}</h3>
      @if (msg()) { <div class="alert alert-success">{{ msg() }}</div> }
      @if (err()) { <div class="alert alert-error">{{ err() }}</div> }
      <form (ngSubmit)="saveQuestion()">
        <div class="grid-4">
          <div class="form-group">
            <label>Course *</label>
            <select class="form-control" [(ngModel)]="form.courseId" name="courseId" required>
              @for (c of courses(); track c.courseId) {
                <option [ngValue]="c.courseId">{{ c.courseCode }} — {{ c.courseName }}</option>
              }
            </select>
          </div>
          <div class="form-group">
            <label>Question Type *</label>
            <select class="form-control" [(ngModel)]="form.questionType" name="questionType" (change)="onTypeChange()">
              <option value="MCQ">Multiple Choice (MCQ)</option>
              <option value="TRUE_FALSE">True / False</option>
            </select>
          </div>
          <div class="form-group">
            <label>Difficulty Level *</label>
            <select class="form-control" [(ngModel)]="form.difficulty" name="difficulty">
              <option value="EASY">Easy</option>
              <option value="MEDIUM">Medium</option>
              <option value="HARD">Hard</option>
            </select>
          </div>
          <div class="form-group">
            <label>Default Marks *</label>
            <input class="form-control" type="number" step="0.5" min="0.5" [(ngModel)]="form.defaultMarks" name="defaultMarks" required />
          </div>
        </div>
        <div class="form-group"><label>Question Text *</label><textarea class="form-control" rows="2" [(ngModel)]="form.questionText" name="questionText" required></textarea></div>
        @if (form.questionType === 'MCQ') {
          <div class="grid-2">
            <div class="form-group"><label>Option A *</label><input class="form-control" [(ngModel)]="form.optionA" name="optionA" required /></div>
            <div class="form-group"><label>Option B *</label><input class="form-control" [(ngModel)]="form.optionB" name="optionB" required /></div>
            <div class="form-group"><label>Option C *</label><input class="form-control" [(ngModel)]="form.optionC" name="optionC" required /></div>
            <div class="form-group"><label>Option D *</label><input class="form-control" [(ngModel)]="form.optionD" name="optionD" required /></div>
          </div>
          <div class="form-group" style="max-width: 240px;">
            <label>Correct Answer *</label>
            <select class="form-control" [(ngModel)]="form.correctOption" name="correctOption">
              <option value="A">Option A</option><option value="B">Option B</option><option value="C">Option C</option><option value="D">Option D</option>
            </select>
          </div>
        } @else {
          <div class="form-group" style="max-width: 240px;">
            <label>Correct Answer *</label>
            <select class="form-control" [(ngModel)]="form.correctOption" name="correctOption">
              <option value="A">True</option><option value="B">False</option>
            </select>
          </div>
        }
        <div style="display:flex; gap:0.5rem;">
          <button class="btn btn-teal" type="submit">{{ editingId ? 'Update Question' : 'Save Question' }}</button>
          @if (editingId) { <button class="btn btn-outline" type="button" (click)="resetForm()">Cancel</button> }
        </div>
      </form>
    </div>

    <div class="card">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem; margin-bottom:0.75rem;">
        <h3 style="margin:0; color:var(--navy);">Existing Questions ({{ questions().length }})</h3>
        <div style="display:flex; align-items:center; gap:0.5rem;">
          <label style="font-size:0.85rem; font-weight:600; color:var(--muted);">Filter by Course:</label>
          <select class="form-control" style="width:auto; padding:0.35rem 0.6rem;" [(ngModel)]="filterCourseId" (change)="loadQuestions()">
            <option [ngValue]="0">All Assigned Courses</option>
            @for (c of courses(); track c.courseId) {
              <option [ngValue]="c.courseId">{{ c.courseCode }} — {{ c.courseName }}</option>
            }
          </select>
        </div>
      </div>
      <table>
        <thead><tr><th>Course</th><th>Question</th><th>Type</th><th>Difficulty</th><th>Correct</th><th>Marks</th><th>Actions</th></tr></thead>
        <tbody>
          @for (q of questions(); track q.questionId) {
            <tr>
              <td><strong>{{ q.courseCode }}</strong><div style="font-size:0.78rem; color:var(--muted);">{{ q.courseName }}</div></td>
              <td>{{ q.questionText }}</td>
              <td>{{ q.questionType }}</td>
              <td><span class="badge badge-in_progress">{{ q.difficulty }}</span></td>
              <td><strong>{{ q.questionType === 'TRUE_FALSE' ? (q.correctOption === 'A' ? 'True' : 'False') : q.correctOption }}</strong></td>
              <td>{{ q.defaultMarks }}</td>
              <td style="white-space:nowrap;">
                <button class="btn btn-sm btn-outline" (click)="edit(q)">Edit</button>
                <button class="btn btn-sm btn-danger" style="margin-left:0.35rem;" (click)="remove(q.questionId)">Delete</button>
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `
})
export class QuestionBankComponent implements OnInit {
  private api = inject(ExamApiService);
  courses = signal<any[]>([]);
  questions = signal<any[]>([]);
  msg = signal('');
  err = signal('');
  editingId: number | null = null;
  filterCourseId = 0;
  form: any = { courseId: 0, questionText: '', questionType: 'MCQ', optionA: '', optionB: '', optionC: '', optionD: '', correctOption: 'A', defaultMarks: 5, difficulty: 'MEDIUM' };

  ngOnInit() {
    this.api.getMyCourses().subscribe(d => { this.courses.set(d); if (d.length > 0) this.form.courseId = d[0].courseId; });
    this.loadQuestions();
  }
  loadQuestions() { this.api.getQuestions(this.filterCourseId || undefined).subscribe(d => this.questions.set(d)); }
  onTypeChange() {
    if (this.form.questionType === 'TRUE_FALSE') { this.form.optionA = 'True'; this.form.optionB = 'False'; this.form.correctOption = 'A'; }
    else { this.form.correctOption = 'A'; }
  }
  saveQuestion() {
    this.msg.set(''); this.err.set('');
    const req = this.editingId ? this.api.updateQuestion(this.editingId, this.form) : this.api.createQuestion(this.form);
    req.subscribe({
      next: (res) => { this.msg.set(res.message); this.resetForm(); this.loadQuestions(); },
      error: (e) => this.err.set(e.error?.message || 'Error saving question.')
    });
  }
  edit(q: any) { this.editingId = q.questionId; this.form = { ...q }; window.scrollTo({ top: 0, behavior: 'smooth' }); }
  remove(id: number) {
    if (!confirm('Delete this question?')) return;
    this.api.deleteQuestion(id).subscribe({ next: () => this.loadQuestions(), error: (e) => this.err.set(e.error?.message || 'Cannot delete question.') });
  }
  resetForm() {
    this.editingId = null;
    this.form.questionText = '';
    this.form.optionC = '';
    this.form.optionD = '';
    if (this.form.questionType === 'TRUE_FALSE') { this.form.optionA = 'True'; this.form.optionB = 'False'; this.form.correctOption = 'A'; }
    else { this.form.optionA = ''; this.form.optionB = ''; this.form.correctOption = 'A'; }
  }
}
