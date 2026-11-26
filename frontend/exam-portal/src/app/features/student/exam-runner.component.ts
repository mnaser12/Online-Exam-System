import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { ExamApiService } from '../../core/services/exam-api.service';

@Component({
  selector: 'app-exam-runner',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (error()) {
      <div class="alert alert-error">{{ error() }}</div>
    } @else if (session()) {
      <div class="card" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem; position:sticky; top:0; z-index:10; border-left: 5px solid var(--teal);">
        <div>
          <div style="font-size:0.82rem; color:var(--muted);">{{ session().courseName }}</div>
          <h2 style="margin:0; color:var(--navy);">{{ session().title }}</h2>
        </div>
        <div style="text-align:right;">
          <div style="font-size:0.8rem; color:var(--muted);">TIME REMAINING</div>
          <div style="font-size:1.6rem; font-weight:800;" [style.color]="remainingSeconds() <= 60 ? 'var(--danger)' : 'var(--navy)'">
            {{ formatTime(remainingSeconds()) }}
          </div>
        </div>
      </div>
      @if (session().instructions) {
        <div class="alert alert-info"><strong>Instructions:</strong> {{ session().instructions }}</div>
      }
      @if (currentQuestion(); as q) {
        <div class="card">
          <div style="display:flex; justify-content:space-between; margin-bottom:0.75rem;">
            <span style="font-weight:700; color:var(--teal);">Question {{ currentIndex() + 1 }} of {{ session().questions.length }}</span>
            <span class="badge badge-in_progress">{{ q.marks }} Marks</span>
          </div>
          <p style="font-size:1.08rem; font-weight:600; color:var(--navy); margin-bottom:1.1rem;">{{ q.questionText }}</p>
          @for (opt of getOptions(q); track opt.key) {
            <label
              style="display:flex; align-items:center; gap:0.75rem; padding:0.75rem 1rem; border:1px solid var(--border); border-radius:8px; margin-bottom:0.6rem; cursor:pointer;"
              [style.background]="answers()[q.questionId] === opt.key ? '#E0F2FE' : '#fff'"
              [style.borderColor]="answers()[q.questionId] === opt.key ? 'var(--teal)' : 'var(--border)'"
            >
              <input type="radio" [name]="'q_' + q.questionId" [checked]="answers()[q.questionId] === opt.key" (change)="selectOption(q.questionId, opt.key)" />
              <span><strong>{{ opt.key }}.</strong> {{ opt.text }}</span>
            </label>
          }
          <div style="display:flex; justify-content:space-between; margin-top:1.25rem;">
            <button class="btn btn-outline" (click)="prev()" [disabled]="currentIndex() === 0">&larr; Previous</button>
            <div style="display:flex; gap:0.5rem;">
              @if (currentIndex() < session().questions.length - 1) {
                <button class="btn btn-primary" (click)="next()">Next &rarr;</button>
              } @else {
                <button class="btn btn-teal" (click)="confirmSubmit()" [disabled]="submitting()">
                  {{ submitting() ? 'Submitting...' : 'Submit Examination' }}
                </button>
              }
            </div>
          </div>
        </div>
      }
      <div class="card">
        <div style="font-size:0.85rem; font-weight:700; margin-bottom:0.5rem; color:var(--navy);">Question Navigator</div>
        <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
          @for (q of session().questions; track q.questionId; let idx = $index) {
            <button class="btn btn-sm" [ngClass]="idx === currentIndex() ? 'btn-primary' : (answers()[q.questionId] ? 'btn-teal' : 'btn-outline')" (click)="currentIndex.set(idx)">
              {{ idx + 1 }}
            </button>
          }
        </div>
      </div>
    }
  `
})
export class ExamRunnerComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private api = inject(ExamApiService);
  session = signal<any>(null);
  currentIndex = signal(0);
  answers = signal<Record<number, string>>({});
  remainingSeconds = signal(0);
  submitting = signal(false);
  error = signal('');
  private timerId: any;

  ngOnInit() {
    const examId = Number(this.route.snapshot.paramMap.get('examId'));
    this.api.startOrResumeExam(examId).subscribe({
      next: (res) => {
        this.session.set(res);
        this.remainingSeconds.set(res.remainingSeconds);
        const initial: Record<number, string> = {};
        for (const q of res.questions) {
          if (q.selectedOption) initial[q.questionId] = q.selectedOption;
        }
        this.answers.set(initial);
        this.startTimer();
      },
      error: (err) => this.error.set(err.error?.message || 'Unable to start examination.')
    });
  }

  ngOnDestroy() { if (this.timerId) clearInterval(this.timerId); }

  private startTimer() {
    this.timerId = setInterval(() => {
      const nextVal = this.remainingSeconds() - 1;
      if (nextVal <= 0) {
        this.remainingSeconds.set(0);
        clearInterval(this.timerId);
        this.submitNow('AUTO');
      } else {
        this.remainingSeconds.set(nextVal);
      }
    }, 1000);
  }

  currentQuestion() { const s = this.session(); return s ? s.questions[this.currentIndex()] : null; }

  getOptions(q: any) {
    if (q.questionType === 'TRUE_FALSE') {
      return [{ key: 'TRUE', text: q.optionA || 'True' }, { key: 'FALSE', text: q.optionB || 'False' }];
    }
    const opts = [{ key: 'A', text: q.optionA }, { key: 'B', text: q.optionB }];
    if (q.optionC) opts.push({ key: 'C', text: q.optionC });
    if (q.optionD) opts.push({ key: 'D', text: q.optionD });
    return opts;
  }

  selectOption(questionId: number, optionKey: string) {
    this.answers.update(map => ({ ...map, [questionId]: optionKey }));
    this.api.saveAnswer(this.session().attemptId, questionId, optionKey).subscribe();
  }

  prev() { if (this.currentIndex() > 0) this.currentIndex.update(i => i - 1); }
  next() { if (this.currentIndex() < this.session().questions.length - 1) this.currentIndex.update(i => i + 1); }

  confirmSubmit() {
    if (confirm('Are you sure you want to submit your examination? You cannot edit answers after submission.')) {
      this.submitNow('MANUAL');
    }
  }

  submitNow(type: 'MANUAL' | 'AUTO') {
    if (this.submitting()) return;
    this.submitting.set(true);
    if (this.timerId) clearInterval(this.timerId);
    const payload = Object.entries(this.answers()).map(([qId, opt]) => ({ questionId: Number(qId), selectedOption: opt }));
    this.api.submitExam(this.session().attemptId, type, payload).subscribe({
      next: (res) => { alert(res.message); this.router.navigate(['/student/results']); },
      error: (err) => { this.submitting.set(false); this.error.set(err.error?.message || 'Submission failed.'); }
    });
  }

  formatTime(totalSec: number): string {
    return `${String(Math.floor(totalSec / 60)).padStart(2, '0')}:${String(totalSec % 60).padStart(2, '0')}`;
  }
}
