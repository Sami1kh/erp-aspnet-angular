import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/** Blocks the route when there is no valid session, redirecting to /login. */
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.isLoggedIn() ? true : router.createUrlTree(['/login']);
};

/**
 * Role guard: reads allowed roles from route data, e.g.
 * { path: 'employees', canActivate: [authGuard, roleGuard], data: { roles: ['Admin','HR'] } }
 * Mirrors the [Authorize(Roles = ...)] attributes on the API controllers.
 */
export const roleGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const roles = (route.data['roles'] as string[] | undefined) ?? [];
  return roles.length === 0 || auth.hasAnyRole(roles)
    ? true
    : router.createUrlTree(['/dashboard']);
};
