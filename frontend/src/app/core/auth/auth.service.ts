import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  perfilTemModulo,
  type LoginResposta,
  type Modulo,
  type UsuarioSessao,
} from '@nexora/shared';
import { Observable, catchError, finalize, firstValueFrom, map, of, shareReplay, tap } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly usuarioSig = signal<UsuarioSessao | null>(null);
  readonly usuario = this.usuarioSig.asReadonly();
  readonly logado = computed(() => this.usuarioSig() !== null);

  /** O access token fica só em memória; o refresh vive em cookie httpOnly. */
  private token: string | null = null;
  private renovacao$: Observable<LoginResposta> | null = null;

  get accessToken(): string | null {
    return this.token;
  }

  temModulo(modulo: Modulo): boolean {
    const u = this.usuarioSig();
    return !!u && perfilTemModulo(u.perfil, modulo);
  }

  login(email: string, senha: string): Observable<UsuarioSessao> {
    return this.http.post<LoginResposta>('/api/auth/login', { email, senha }).pipe(
      tap((r) => this.aplicar(r)),
      map((r) => r.usuario),
    );
  }

  /** Uma renovação por vez: chamadas simultâneas compartilham a mesma requisição. */
  renovar(): Observable<LoginResposta> {
    this.renovacao$ ??= this.http.post<LoginResposta>('/api/auth/refresh', {}).pipe(
      tap((r) => this.aplicar(r)),
      finalize(() => (this.renovacao$ = null)),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    return this.renovacao$;
  }

  /** Chamado na inicialização do app: recupera a sessão pelo cookie, se houver. */
  async restaurarSessao(): Promise<void> {
    await firstValueFrom(this.renovar().pipe(catchError(() => of(null))));
  }

  sair(): void {
    this.http
      .post<void>('/api/auth/logout', {})
      .pipe(catchError(() => of(null)))
      .subscribe(() => {
        this.limpar();
        void this.router.navigate(['/login']);
      });
  }

  limpar(): void {
    this.token = null;
    this.usuarioSig.set(null);
  }

  private aplicar(r: LoginResposta): void {
    this.token = r.accessToken;
    this.usuarioSig.set(r.usuario);
  }
}
