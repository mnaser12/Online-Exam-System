import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div style="max-width: 440px; margin: 2.5rem auto;">
      <div class="card">
        <h2 style="margin-top:0; color: var(--navy);">Sign In to GalaxyExam</h2>
        <p style="color: var(--muted); font-size: 0.9rem;">Enter your academic credentials to access your portal.</p>
        @if (error()) { <div class="alert alert-error">{{ error() }}</div> }
        <form (ngSubmit)="onSubmit()">
          <div class="form-group">
            <label>Email Address</label>
            <input class="form-control" type="email" [(ngModel)]="email" name="email" required placeholder="name@galaxyexam.edu" />
          </div>
          <div class="form-group">
            <label>Password</label>
            <input class="form-control" type="password" [(ngModel)]="password" name="password" required placeholder="••••••••" />
          </div>
          <button class="btn btn-primary" style="width: 100%;" type="submit" [disabled]="loading()">
            {{ loading() ? 'Signing in...' : 'Login' }}
          </button>
        </form>
        <div style="margin-top: 1.1rem; text-align: center; font-size: 0.88rem;">
          New student? <a routerLink="/register" style="color: var(--teal); font-weight: 600;">Create a Student Account</a>
        </div>
        <hr style="border:none; border-top:1px solid var(--border); margin: 1.2rem 0;" />
        <div style="font-size: 0.8rem; color: var(--muted);">
          <strong>Demo Accounts (Password: <code>Password123!</code>)</strong><br/>
          Student: <code>sara.haddad&#64;student.edu</code><br/>
          Instructor: <code>tariq.mansoor&#64;galaxyexam.edu</code><br/>
          Admin: <code>admin&#64;galaxyexam.edu</code>
        </div>
      </div>
    </div>
  `
})
export class LoginComponent implements OnInit {
  private auth = inject(AuthService);
  private router = inject(Router);
  email = '';
  password = '';
  loading = signal(false);
  error = signal('');

  ngOnInit() {
    if (this.auth.isLoggedIn()) {
      this.router.navigate([this.auth.hasRole(['STUDENT']) ? '/student/dashboard' : '/manage/dashboard']);
    }
  }

  onSubmit() {
    this.error.set('');
    if (!this.email || !this.password) {
      this.error.set('Please enter both email and password.');
      return;
    }
    this.loading.set(true);
    this.auth.login(this.email, this.password).subscribe({
      next: (user) => {
        this.loading.set(false);
        this.router.navigate([user.role === 'STUDENT' ? '/student/dashboard' : '/manage/dashboard']);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err.error?.message || 'Invalid credentials or server unreachable.');
      }
    });
  }
}
