import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const roleGuard = (allowedRoles: string[]): CanActivateFn => {
  return () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    if (!auth.isLoggedIn()) return router.createUrlTree(['/login']);
    if (!auth.hasRole(allowedRoles)) {
      return router.createUrlTree([auth.hasRole(['STUDENT']) ? '/student/dashboard' : '/manage/dashboard']);
    }
    return true;
  };
};
