import { Component, inject } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from './core/services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  formatRole(role: string | null | undefined): string {
    if (!role) return '';
    const r = role.trim().toUpperCase();
    if (r === 'ADMIN' || r === 'SYSTEM_ADMIN' || r === 'SYSTEM ADMIN') return 'System Admin';
    if (r === 'INSTRUCTOR') return 'Instructor';
    if (r === 'STUDENT') return 'Student';
    return r.toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  }
  auth = inject(AuthService);
}
