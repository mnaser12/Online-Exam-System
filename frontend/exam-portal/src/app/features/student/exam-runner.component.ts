import { Component, OnInit, OnDestroy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ExamApiService } from '../../core/services/exam-api.service';

@Component({
  selector: 'app-exam-runner',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    @if (error()) {
      <div class="alert alert-error">{{ error() }}</div>
      <a routerLink="/student/exams" class="btn btn-outline">&larr; Back to Available Exams</a>
    } @else if (submissionReceipt(); as receipt) {
      <div style="max-width: 680px; margin: 1.5rem auto;">
        <div class="card" style="border-top: 5px solid #16a34a;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.75rem;">
            <span class="badge" style="background:#dcfce7; color:#166534;">SUBMISSION CONFIRMED</span>
            <span style="font-size:0.85rem; color:var(--muted);">Reference: <strong>REF-ATT-{{ receipt.attemptId }}</strong></span>
          </div>

          <h2 style="margin:0 0 0.4rem; color:var(--navy);">{{ receipt.message }}</h2>
          <p style="color:var(--muted); margin:0 0 1.25rem; font-size:0.92rem;">
            Your answers have been locked and recorded in the database. No further edits can be made to this attempt.
          </p>

          <div style="background:#f8fafc; border:1px solid var(--border); border-radius:8px; padding:1rem; margin-bottom:1.25rem; font-size:0.9rem;">
            <div style="display:flex; justify-content:space-between; padding:0.35rem 0; border-bottom:1px solid var(--border);">
              <span style="color:var(--muted);">Examination Title</span>
              <strong>{{ receipt.examTitle || session()?.title }}</strong>
            </div>
            <div style="display:flex; justify-content:space-between; padding:0.35rem 0; border-bottom:1px solid var(--border);">
              <span style="color:var(--muted);">Course</span>
              <strong>{{ receipt.courseCode }} {{ receipt.courseName ? '— ' + receipt.courseName : '' }}</strong>
            </div>
            <div style="display:flex; justify-content:space-between; padding:0.35rem 0; border-bottom:1px solid var(--border);">
              <span style="color:var(--muted);">Submission Reference / Attempt</span>
              <strong>REF-ATT-{{ receipt.attemptId }} (Attempt #{{ receipt.attemptNumber || session()?.attemptNumber }})</strong>
            </div>
            <div style="display:flex; justify-content:space-between; padding:0.35rem 0; border-bottom:1px solid var(--border);">
              <span style="color:var(--muted);">Submission Time</span>
              <strong>{{ receipt.submittedAt | date:'medium' }}</strong>
            </div>
            <div style="display:flex; justify-content:space-between; padding:0.35rem 0; border-bottom:1px solid var(--border);">
              <span style="color:var(--muted);">Submission Mode</span>
              <strong>{{ receipt.submissionType === 'AUTO' ? 'Automatic (Timer Expired)' : 'Manual Submission' }}</strong>
            </div>
            <div style="display:flex; justify-content:space-between; padding:0.35rem 0;">
              <span style="color:var(--muted);">Attempt Status</span>
              <span class="badge badge-completed">{{ receipt.status }}</span>
            </div>
          </div>

          @if (receipt.resultsReleased) {
            <div class="alert alert-success" style="margin-bottom:1.25rem;">
              <strong>Immediate Score Released:</strong> {{ receipt.obtainedMarks }} / {{ receipt.maxMarks }} ({{ receipt.percentage }}%)
            </div>
          } @else {
            <div class="alert alert-info" style="margin-bottom:1.25rem;">
              Your score and answer breakdown will appear on the <strong>My Results</strong> page once your instructor releases grades.
            </div>
          }

          <div style="display:flex; justify-content:space-between; align-items:center; gap:0.75rem; flex-wrap:wrap;">
            <a routerLink="/student/dashboard" class="btn btn-outline">&larr; Return to Dashboard</a>
            <a routerLink="/student/results" class="btn btn-teal">Go to My Results &rarr;</a>
          </div>
        </div>
      </div>
    } @else if (!session()) {
      <div style="max-width: 720px; margin: 1rem auto;">
        <div class="card" style="border-top: 5px solid var(--navy);">
          @if (loadingMeta()) {
            <p style="color: var(--muted); margin:0;">Loading examination details...</p>
          } @else if (examMeta(); as meta) {
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.5rem;">
              <span class="badge badge-in_progress">{{ meta.courseCode }} — {{ meta.courseName }}</span>
              <span class="badge" [ngClass]="'badge-' + (meta.availability || 'available').toLowerCase()">{{ meta.availability }}</span>
            </div>
            <h2 style="margin: 0.25rem 0 0.75rem; color: var(--navy);">{{ meta.title }}</h2>

            <div class="grid-3" style="margin-bottom: 1rem;">
              <div style="background:#f8fafc; padding:0.75rem; border-radius:8px; border:1px solid var(--border);">
                <div style="font-size:0.78rem; color:var(--muted);">DURATION</div>
                <div style="font-size:1.15rem; font-weight:700; color:var(--navy);">{{ meta.durationMinutes }} Minutes</div>
              </div>
              <div style="background:#f8fafc; padding:0.75rem; border-radius:8px; border:1px solid var(--border);">
                <div style="font-size:0.78rem; color:var(--muted);">QUESTIONS &amp; MARKS</div>
                <div style="font-size:1.15rem; font-weight:700; color:var(--navy);">{{ meta.questionCount || 'All' }} Questions &bull; {{ meta.maxMarks }} Marks</div>
              </div>
              <div style="background:#f8fafc; padding:0.75rem; border-radius:8px; border:1px solid var(--border);">
                <div style="font-size:0.78rem; color:var(--muted);">ATTEMPTS ALLOWED</div>
                <div style="font-size:1.15rem; font-weight:700; color:var(--navy);">{{ meta.attemptsUsed }} / {{ meta.maxAttempts }} Used</div>
              </div>
            </div>

            <div style="background:#f8fafc; padding:0.85rem 1rem; border-radius:8px; border:1px solid var(--border); margin-bottom:1rem; font-size:0.88rem;">
              <div><strong>Permitted Start Time:</strong> {{ meta.startTime | date:'medium' }}</div>
              <div style="margin-top:0.25rem;"><strong>Permitted End Time:</strong> {{ meta.endTime | date:'medium' }}</div>
              <div style="margin-top:0.25rem;"><strong>Passing Mark:</strong> {{ meta.passingMark }} / {{ meta.maxMarks }}</div>
            </div>

            <div class="alert alert-info" style="margin-bottom:1rem;">
              <strong>Examination Instructions:</strong>
              <p style="margin:0.4rem 0 0; line-height:1.5;">
                {{ meta.instructions || 'Read each question carefully. Your answers are saved automatically as you select them. Once started, the countdown timer cannot be paused and the exam will submit automatically when time expires.' }}
              </p>
            </div>

            @if (meta.availability === 'AVAILABLE' || meta.availability === 'IN_PROGRESS') {
              <label style="display:flex; align-items:flex-start; gap:0.65rem; padding:0.85rem; background:#fffbeb; border:1px solid #fde68a; border-radius:8px; margin-bottom:1.1rem; cursor:pointer; font-size:0.9rem;">
                <input type="checkbox" [(ngModel)]="readyConfirmed" style="margin-top:0.2rem;" />
                <span>
                  I have read the instructions and permitted schedule above, understand that this will record my attempt start time immediately, and am ready to begin.
                </span>
              </label>

              <div style="display:flex; justify-content:space-between; align-items:center; gap:0.75rem;">
                <a routerLink="/student/exams" class="btn btn-outline">&larr; Cancel / Back</a>
                <button class="btn btn-teal" (click)="beginExam()" [disabled]="!readyConfirmed || starting()">
                  {{ starting() ? 'Starting Attempt...' : (meta.availability === 'IN_PROGRESS' ? 'Resume Examination' : 'Confirm & Start Examination') }}
                </button>
              </div>
            } @else {
              <div class="alert alert-error">This examination is currently <strong>{{ meta.availability }}</strong> and cannot be started.</div>
              <a routerLink="/student/exams" class="btn btn-outline">&larr; Back to Available Exams</a>
            }
          }
        </div>
      </div>
    } @else {
      <div class="card" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem; position:sticky; top:0; z-index:10; border-left: 5px solid var(--teal);">
        <div>
          <div style="font-size:0.82rem; color:var(--muted);">{{ session().courseName }} &bull; Attempt #{{ session().attemptNumber }}</div>
          <h2 style="margin:0; color:var(--navy);">{{ session().title }}</h2>
          <div style="font-size:0.8rem; margin-top:0.25rem; display:flex; align-items:center; gap:0.75rem; flex-wrap:wrap;">
            <span>Answered: <strong>{{ answeredCount() }} / {{ session().questions.length }}</strong></span>
            <span [style.color]="saveStatus() === 'error' ? 'var(--danger)' : 'var(--teal)'">
              {{ saveStatus() === 'saving' ? 'Saving answer...' : (saveStatus() === 'error' ? 'Save warning — will sync on submit' : 'Answers auto-saved') }}
            </span>
          </div>
        </div>
        <div style="display:flex; align-items:center; gap:1.25rem;">
          <div style="text-align:right;">
            <div style="font-size:0.8rem; color:var(--muted);">TIME REMAINING</div>
            <div style="font-size:1.6rem; font-weight:800;" [style.color]="remainingSeconds() <= 60 ? 'var(--danger)' : 'var(--navy)'">
              {{ formatTime(remainingSeconds()) }}
            </div>
          </div>
          <button class="btn btn-teal" (click)="openReview()" [disabled]="submitting()">
            Review &amp; Submit
          </button>
        </div>
      </div>

      @if (showReview()) {
        <div class="card" style="border: 2px solid var(--navy); background: #f8fafc;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.75rem;">
            <h3 style="margin:0; color:var(--navy);">Pre-Submission Review</h3>
            <button class="btn btn-sm btn-outline" (click)="showReview.set(false)">Continue Editing</button>
          </div>

          <div style="display:flex; gap:1rem; flex-wrap:wrap; margin-bottom:0.85rem; font-size:0.9rem;">
            <span>Total Questions: <strong>{{ session().questions.length }}</strong></span>
            <span style="color:#166534;">Answered: <strong>{{ answeredCount() }}</strong></span>
            <span [style.color]="unansweredQuestions().length > 0 ? '#b45309' : '#166534'">
              Unanswered: <strong>{{ unansweredQuestions().length }}</strong>
            </span>
          </div>

          @if (unansweredQuestions().length > 0) {
            <div style="padding:0.85rem; background:#fffbeb; border:1px solid #fde68a; border-radius:8px; margin-bottom:1rem;">
              <strong style="color:#92400e;">Unanswered Questions (click any number to jump and answer):</strong>
              <div style="display:flex; gap:0.45rem; flex-wrap:wrap; margin-top:0.5rem;">
                @for (uq of unansweredQuestions(); track uq.questionId) {
                  <button class="btn btn-sm btn-outline" style="border-color:#f59e0b; color:#92400e;" (click)="jumpToQuestion(uq.index)">
                    Question {{ uq.index + 1 }} ({{ uq.marks }} pts)
                  </button>
                }
              </div>
            </div>
          } @else {
            <div class="alert alert-success" style="margin-bottom:1rem;">
              All {{ session().questions.length }} questions have been answered. You may still review or change any answer before final submission.
            </div>
          }

          <div style="display:flex; justify-content:flex-end; gap:0.75rem;">
            <button class="btn btn-outline" (click)="showReview.set(false)">Back to Questions</button>
            <button class="btn btn-teal" (click)="submitNow('MANUAL')" [disabled]="submitting()">
              {{ submitting() ? 'Submitting Examination...' : 'Confirm Final Submission' }}
            </button>
          </div>
        </div>
      }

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
                <button class="btn btn-teal" (click)="openReview()" [disabled]="submitting()">
                  Review &amp; Submit Examination
                </button>
              }
            </div>
          </div>
        </div>
      }
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.5rem;">
          <span style="font-size:0.85rem; font-weight:700; color:var(--navy);">Question Navigator</span>
          <span style="font-size:0.78rem; color:var(--muted);">Teal = Answered &bull; Outline = Unanswered</span>
        </div>
        <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
          @for (q of session().questions; track q.questionId; let idx = $index) {
            <button class="btn btn-sm" [ngClass]="idx === currentIndex() ? 'btn-primary' : (answers()[q.questionId] ? 'btn-teal' : 'btn-outline')" (click)="jumpToQuestion(idx)">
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

  examId = 0;
  examMeta = signal<any>(null);
  loadingMeta = signal(true);
  readyConfirmed = false;
  starting = signal(false);

  session = signal<any>(null);
  currentIndex = signal(0);
  answers = signal<Record<number, string>>({});
  remainingSeconds = signal(0);
  submitting = signal(false);
  submissionReceipt = signal<any>(null);
  saveStatus = signal<'idle' | 'saving' | 'saved' | 'error'>('idle');
  showReview = signal(false);
  error = signal('');
  private timerId: any;

  answeredCount = computed(() => Object.keys(this.answers()).length);

  unansweredQuestions = computed(() => {
    const s = this.session();
    if (!s?.questions) return [];
    const ansMap = this.answers();
    return s.questions
      .map((q: any, index: number) => ({ ...q, index }))
      .filter((q: any) => !ansMap[q.questionId]);
  });

  ngOnInit() {
    this.examId = Number(this.route.snapshot.paramMap.get('examId'));
    this.api.getStudentExams().subscribe({
      next: (list) => {
        const found = list.find((e: any) => e.examId === this.examId);
        this.loadingMeta.set(false);
        if (!found) {
          this.error.set('Examination not found or you are not enrolled in this course.');
          return;
        }
        this.examMeta.set(found);
      },
      error: (err) => {
        this.loadingMeta.set(false);
        this.error.set(err.error?.message || 'Unable to load examination details.');
      }
    });
  }

  beginExam() {
    if (!this.readyConfirmed || this.starting()) return;
    this.starting.set(true);
    this.error.set('');
    this.api.startOrResumeExam(this.examId).subscribe({
      next: (res) => {
        this.starting.set(false);
        this.session.set(res);
        this.remainingSeconds.set(res.remainingSeconds);
        const initial: Record<number, string> = {};
        for (const q of res.questions) {
          if (q.selectedOption) initial[q.questionId] = q.selectedOption;
        }
        this.answers.set(initial);
        this.startTimer();
      },
      error: (err) => {
        this.starting.set(false);
        this.error.set(err.error?.message || 'Unable to start examination.');
      }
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
      return [{ key: 'A', text: q.optionA || 'True' }, { key: 'B', text: q.optionB || 'False' }];
    }
    const opts = [{ key: 'A', text: q.optionA }, { key: 'B', text: q.optionB }];
    if (q.optionC) opts.push({ key: 'C', text: q.optionC });
    if (q.optionD) opts.push({ key: 'D', text: q.optionD });
    return opts;
  }

  selectOption(questionId: number, optionKey: string) {
    this.answers.update(map => ({ ...map, [questionId]: optionKey }));
    this.saveStatus.set('saving');
    this.api.saveAnswer(this.session().attemptId, questionId, optionKey).subscribe({
      next: () => this.saveStatus.set('saved'),
      error: () => this.saveStatus.set('error')
    });
  }

  jumpToQuestion(index: number) {
    this.currentIndex.set(index);
    this.showReview.set(false);
  }

  prev() { if (this.currentIndex() > 0) this.currentIndex.update(i => i - 1); }
  next() { if (this.currentIndex() < this.session().questions.length - 1) this.currentIndex.update(i => i + 1); }

  openReview() {
    this.showReview.set(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  submitNow(type: 'MANUAL' | 'AUTO') {
    if (this.submitting()) return;
    this.submitting.set(true);
    if (this.timerId) clearInterval(this.timerId);
    const payload = Object.entries(this.answers()).map(([qId, opt]) => ({ questionId: Number(qId), selectedOption: opt }));
    this.api.submitExam(this.session().attemptId, type, payload).subscribe({
      next: (res) => { this.submitting.set(false); this.showReview.set(false); this.submissionReceipt.set(res); window.scrollTo({ top: 0, behavior: 'smooth' }); },
      error: (err) => { this.submitting.set(false); this.error.set(err.error?.message || 'Submission failed.'); }
    });
  }

  formatTime(totalSec: number): string {
    return `${String(Math.floor(totalSec / 60)).padStart(2, '0')}:${String(totalSec % 60).padStart(2, '0')}`;
  }
}


