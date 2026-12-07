import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { ACESSO_MODULO, PERFIS, perfilTemModulo, type Perfil } from '@nexora/shared';
import { tratarErros } from './erros';
import { exigirModulo, exigirPerfil } from './rbac';

function appComo(perfil: Perfil | null) {
  const app = express();
  app.use((req, _res, next) => {
    if (perfil) req.usuario = { id: 1, nome: 'T', email: 't@t.com', perfil, setorId: null };
    next();
  });
  app.get('/rh', exigirModulo('rh'), (_req, res) => void res.json({ ok: true }));
  app.get('/compras', exigirModulo('compras'), (_req, res) => void res.json({ ok: true }));
  app.get('/admin', exigirModulo('admin'), (_req, res) => void res.json({ ok: true }));
  app.get('/so-diretor', exigirPerfil('DIRETOR'), (_req, res) => void res.json({ ok: true }));
  app.use(tratarErros);
  return app;
}

describe('RBAC', () => {
  it('coordenador de RH acessa RH e é barrado em Compras e Admin', async () => {
    const app = appComo('COORD_RH');
    expect((await request(app).get('/rh')).status).toBe(200);
    expect((await request(app).get('/compras')).status).toBe(403);
    expect((await request(app).get('/admin')).status).toBe(403);
  });

  it('coordenador de Compras acessa Compras e é barrado em RH', async () => {
    const app = appComo('COORD_COMPRAS');
    expect((await request(app).get('/compras')).status).toBe(200);
    expect((await request(app).get('/rh')).status).toBe(403);
  });

  it('sem usuário autenticado retorna 401', async () => {
    const res = await request(appComo(null)).get('/rh');
    expect(res.status).toBe(401);
    expect(res.body.erro.codigo).toBe('NAO_AUTENTICADO');
  });

  it('exigirPerfil libera só os perfis listados', async () => {
    expect((await request(appComo('DIRETOR')).get('/so-diretor')).status).toBe(200);
    expect((await request(appComo('GERENTE_ADM')).get('/so-diretor')).status).toBe(403);
  });

  it('somente o gerente administrativo acessa o módulo admin', () => {
    const comAdmin = PERFIS.filter((p) => perfilTemModulo(p, 'admin'));
    expect(comAdmin).toEqual(['GERENTE_ADM']);
  });

  it('coordenador de RH não vê Compras nem Estoque; diretor vê as áreas de negócio', () => {
    expect(ACESSO_MODULO.COORD_RH).not.toContain('compras');
    expect(ACESSO_MODULO.COORD_RH).not.toContain('estoque');
    expect(ACESSO_MODULO.DIRETOR).toEqual(
      expect.arrayContaining(['rh', 'compras', 'estoque', 'dashboard']),
    );
  });
});
