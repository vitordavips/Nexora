import { HttpErrorResponse, type HttpInterceptorFn, type HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from './auth.service';

const ROTAS_PUBLICAS = /^\/api\/auth\/(login|refresh|logout)$/;

/** Anexa o Bearer e, se a API responder 401, renova a sessão uma vez e repete a chamada. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith('/api/') || ROTAS_PUBLICAS.test(req.url)) return next(req);

  const auth = inject(AuthService);
  const router = inject(Router);
  const comToken = (r: HttpRequest<unknown>) =>
    auth.accessToken ? r.clone({ setHeaders: { Authorization: `Bearer ${auth.accessToken}` } }) : r;

  return next(comToken(req)).pipe(
    catchError((erro: unknown) => {
      if (!(erro instanceof HttpErrorResponse) || erro.status !== 401) {
        return throwError(() => erro);
      }
      return auth.renovar().pipe(
        switchMap(() => next(comToken(req))),
        catchError((e: unknown) => {
          auth.limpar();
          void router.navigate(['/login']);
          return throwError(() => e);
        }),
      );
    }),
  );
};
