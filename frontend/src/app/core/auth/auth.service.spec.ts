import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { LoginResposta } from '@nexora/shared';
import { AuthService } from './auth.service';

const resposta = (perfil: LoginResposta['usuario']['perfil'] = 'COORD_RH'): LoginResposta => ({
  accessToken: 'tok-1',
  usuario: { id: 1, nome: 'Ana', email: 'ana@empresa.com', perfil, setorId: null },
});

describe('AuthService', () => {
  let auth: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('login guarda usuário e token em memória', () => {
    auth.login('ana@empresa.com', 'x').subscribe();
    http.expectOne('/api/auth/login').flush(resposta());
    expect(auth.logado()).toBe(true);
    expect(auth.accessToken).toBe('tok-1');
    expect(localStorage.length).toBe(0);
  });

  it('temModulo segue a tabela de acesso do perfil', () => {
    auth.login('ana@empresa.com', 'x').subscribe();
    http.expectOne('/api/auth/login').flush(resposta('COORD_RH'));
    expect(auth.temModulo('rh')).toBe(true);
    expect(auth.temModulo('compras')).toBe(false);
    expect(auth.temModulo('admin')).toBe(false);
  });

  it('renovações simultâneas compartilham uma única requisição', () => {
    auth.renovar().subscribe();
    auth.renovar().subscribe();
    http.expectOne('/api/auth/refresh').flush(resposta());
    expect(auth.logado()).toBe(true);
  });

  it('restaurarSessao sem cookie válido deixa o app anônimo, sem lançar erro', async () => {
    const promessa = auth.restaurarSessao();
    http.expectOne('/api/auth/refresh').flush({}, { status: 401, statusText: 'Unauthorized' });
    await promessa;
    expect(auth.logado()).toBe(false);
  });
});
