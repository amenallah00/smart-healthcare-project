import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isAuthenticated()) {
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  }

  const expectedRoles = route.data?.['roles'] as string[] | undefined;
  if (expectedRoles && expectedRoles.length > 0) {
    const userRole = auth.currentRole();
    if (!userRole || !expectedRoles.includes(userRole)) {
      // Redirige vers la page d'accueil ou portail si non autorisé
      return router.createUrlTree(userRole === 'ROLE_PATIENT' ? ['/portail'] : ['/supervision']);
    }
  }

  return true;
};
