import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import type { Modulo } from '@nexora/shared';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.logado() ? true : inject(Router).createUrlTree(['/login']);
};

/** Só esconde a rota no front; a API continua validando a permissão. */
export const moduloGuard =
  (modulo: Modulo): CanActivateFn =>
  () =>
    inject(AuthService).temModulo(modulo) ? true : inject(Router).createUrlTree(['/inicio']);
