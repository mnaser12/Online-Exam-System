import { environment } from '../../../environments/environment';
import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs/operators';

export interface AuthUser {
  userId: number;
  fullName: string;
  email: string;
  role: 'STUDENT' | 'INSTRUCTOR' | 'ADMIN';
  studentNumber?: string;
  token: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private readonly apiUrl = `${environment.apiBaseUrl}/auth`;

  currentUser = signal<AuthUser | null>(this.loadStoredUser());

  private loadStoredUser(): AuthUser | null {
    const raw = localStorage.getItem('exam_user');
    return raw ? JSON.parse(raw) : null;
  }

  login(email: string, password: string) {
    return this.http.post<AuthUser>(`${this.apiUrl}/login`, { email, password }).pipe(
      tap((user) => {
        localStorage.setItem('exam_token', user.token);
        localStorage.setItem('exam_user', JSON.stringify(user));
        this.currentUser.set(user);
      })
    );
  }

  register(payload: {
    fullName: string;
    email: string;
    studentNumber: string;
    password: string;
    courseIds: number[];
  }) {
    return this.http.post<{ message: string; userId: number }>(`${this.apiUrl}/register`, payload);
  }

  logout() {
    localStorage.removeItem('exam_token');
    localStorage.removeItem('exam_user');
    this.currentUser.set(null);
    this.router.navigate(['/login']);
  }

  isLoggedIn(): boolean {
    return !!this.currentUser();
  }

  hasRole(roles: string[]): boolean {
    const user = this.currentUser();
    return !!user && roles.includes(user.role);
  }
}


