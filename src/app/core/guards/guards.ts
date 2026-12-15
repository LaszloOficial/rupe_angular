import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Role } from '../models';
import { AuthService } from '../services/auth.service';

/** Páginas públicas (inicio, acceso): si ya hay sesión se envía al panel. */
export const guestOnlyGuard: CanActivateFn = (route) => {
  const redirectTo = route.data['redirectTo'] ?? '/panel/principal';
  return inject(AuthService).isLoggedIn() ? inject(Router).createUrlTree([redirectTo]) : true;
};

/** Exige sesión iniciada con alguno de los roles indicados. */
export function roleGuard(...roles: Role[]): CanActivateFn {
  return () => {
    const role = inject(AuthService).role();
    const router = inject(Router);
    if (!role) return router.createUrlTree(['/acceder']);
    return roles.includes(role) ? true : router.createUrlTree(['/panel/principal']);
  };
}
