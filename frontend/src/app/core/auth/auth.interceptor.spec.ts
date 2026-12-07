import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import type { LoginResposta } from '@nexora/shared';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';

const sessao = (token: string): LoginResposta => ({
  accessToken: token,
  usuario: { id: 1, nome: 'Ana', email: 'ana@empresa.com', perfil: 'DIRETOR', setorId: null },
});

describe('authInterceptor', () => {
  let cliente: HttpClient;
  let http: HttpTestingController;
  let auth: AuthService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    cliente = TestBed.inject(HttpClient);
    http = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    auth.login('a@a.com', 'x').subscribe();
    http.expectOne('/api/auth/login').flush(sessao('tok-1'));
  });

  afterEach(() => http.verify());

  it('anexa o Bearer nas chamadas à API', () => {
    cliente.get('/api/setores').subscribe();
    const req = http.expectOne('/api/setores');
    expect(req.request.headers.get('Authorization')).toBe('Bearer tok-1');
    req.flush([]);
  });

  it('não anexa token em rotas públicas nem em URLs externas', () => {
    cliente.post('/api/auth/login', {}).subscribe();
    expect(http.expectOne('/api/auth/login').request.headers.has('Authorization')).toBe(false);
    cliente.get('https://outro.site/x').subscribe();
    const ext = http.expectOne('https://outro.site/x');
    expect(ext.request.headers.has('Authorization')).toBe(false);
    ext.flush({});
  });

  it('em 401 renova a sessão e repete a chamada com o novo token', () => {
    let resultado: unknown;
    cliente.get('/api/setores').subscribe((r) => (resultado = r));

    http.expectOne('/api/setores').flush({}, { status: 401, statusText: 'Unauthorized' });
    http.expectOne('/api/auth/refresh').flush(sessao('tok-2'));

    const repetida = http.expectOne('/api/setores');
    expect(repetida.request.headers.get('Authorization')).toBe('Bearer tok-2');
    repetida.flush(['ok']);
    expect(resultado).toEqual(['ok']);
  });

  it('se a renovação falhar, limpa a sessão e volta ao login', () => {
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    let falhou = false;
    cliente.get('/api/setores').subscribe({ error: () => (falhou = true) });

    http.expectOne('/api/setores').flush({}, { status: 401, statusText: 'Unauthorized' });
    http.expectOne('/api/auth/refresh').flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(falhou).toBe(true);
    expect(auth.logado()).toBe(false);
    expect(navegar).toHaveBeenCalledWith(['/login']);
  });

  it('erro diferente de 401 não dispara renovação', () => {
    let status = 0;
    cliente.get('/api/usuarios').subscribe({ error: (e) => (status = e.status) });
    http.expectOne('/api/usuarios').flush({}, { status: 403, statusText: 'Forbidden' });
    expect(status).toBe(403);
  });
});
