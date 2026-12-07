import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, type UrlTree } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { authGuard, moduloGuard } from './auth.guard';
import { AuthService } from './auth.service';

function executar(guard: () => unknown) {
  return TestBed.runInInjectionContext(guard);
}

describe('guards', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  it('authGuard manda para /login quando não há sessão', () => {
    const r = executar(() => authGuard(null as never, null as never)) as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(r)).toBe('/login');
  });

  it('moduloGuard barra perfil sem acesso e libera quem tem', () => {
    const auth = TestBed.inject(AuthService);
    // simula uma sessão sem passar pela rede
    (auth as unknown as { usuarioSig: { set(v: unknown): void } }).usuarioSig.set({
      id: 1,
      nome: 'Ana',
      email: 'a@a.com',
      perfil: 'COORD_RH',
      setorId: null,
    });

    const admin = executar(() => moduloGuard('admin')(null as never, null as never)) as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(admin)).toBe('/inicio');
    expect(executar(() => moduloGuard('rh')(null as never, null as never))).toBe(true);
  });
});
