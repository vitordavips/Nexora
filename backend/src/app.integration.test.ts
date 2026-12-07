import { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { criarApp } from './app';
import { hashSenha } from './core/security/senha';

/**
 * Teste de ponta a ponta com MySQL real. Só roda com RUN_DB_TESTS=1 e um
 * DATABASE_URL de banco de TESTE já migrado (`prisma migrate deploy`).
 */
const rodar = process.env['RUN_DB_TESTS'] === '1';

describe.skipIf(!rodar)('API com MySQL real', () => {
  const prisma = new PrismaClient();
  const sufixo = Date.now();
  const emailAdmin = `admin+${sufixo}@teste.local`;
  const emailRh = `rh+${sufixo}@teste.local`;
  const senha = 'senha-valida-123';
  const app = criarApp(prisma);

  beforeAll(async () => {
    await prisma.usuario.create({
      data: {
        nome: 'Admin Teste',
        email: emailAdmin,
        perfil: 'GERENTE_ADM',
        senhaHash: await hashSenha(senha),
      },
    });
  });

  afterAll(async () => {
    const ids = (
      await prisma.usuario.findMany({ where: { email: { endsWith: `+${sufixo}@teste.local` } } })
    ).map((u) => u.id);
    await prisma.auditoria.deleteMany({ where: { OR: [{ usuarioId: { in: ids } }] } });
    await prisma.refreshToken.deleteMany({ where: { usuarioId: { in: ids } } });
    await prisma.usuario.deleteMany({ where: { id: { in: ids } } });
    await prisma.$disconnect();
  });

  it('fluxo completo: login, RBAC, auditoria, refresh e logout', async () => {
    // sem token
    expect((await request(app).get('/api/usuarios')).status).toBe(401);

    // admin entra e cria um coordenador de RH
    const admin = request.agent(app);
    const login = await admin.post('/api/auth/login').send({ email: emailAdmin, senha });
    expect(login.status).toBe(200);
    expect(login.headers['set-cookie']?.[0]).toMatch(/HttpOnly/i);
    const tokenAdmin = login.body.accessToken as string;

    const criado = await request(app)
      .post('/api/usuarios')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ nome: 'Coord RH', email: emailRh, perfil: 'COORD_RH', senha });
    expect(criado.status).toBe(201);
    expect(criado.body).not.toHaveProperty('senhaHash');

    // e-mail repetido
    const dup = await request(app)
      .post('/api/usuarios')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ nome: 'Coord RH', email: emailRh, perfil: 'COORD_RH', senha });
    expect(dup.status).toBe(409);

    // coordenador de RH não gerencia usuários, mas lê setores
    const rh = await request(app).post('/api/auth/login').send({ email: emailRh, senha });
    const tokenRh = rh.body.accessToken as string;
    expect(
      (await request(app).get('/api/usuarios').set('Authorization', `Bearer ${tokenRh}`)).status,
    ).toBe(403);
    expect(
      (await request(app).get('/api/setores').set('Authorization', `Bearer ${tokenRh}`)).status,
    ).toBe(200);

    // auditoria da criação existe e não guarda a senha
    const aud = await prisma.auditoria.findFirst({
      where: { entidade: 'Usuario', entidadeId: String(criado.body.id), acao: 'CRIAR' },
    });
    expect(aud).not.toBeNull();
    expect(JSON.stringify(aud)).not.toMatch(/senha/i);

    // refresh rotaciona; logout invalida
    const refresh = await admin.post('/api/auth/refresh');
    expect(refresh.status).toBe(200);
    expect(refresh.body.accessToken).toBeTruthy();
    expect((await admin.post('/api/auth/logout')).status).toBe(204);
    expect((await admin.post('/api/auth/refresh')).status).toBe(401);

    // desativar o coordenador derruba o acesso imediatamente
    await request(app)
      .patch(`/api/usuarios/${criado.body.id}`)
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ ativo: false });
    expect(
      (await request(app).get('/api/auth/me').set('Authorization', `Bearer ${tokenRh}`)).status,
    ).toBe(401);
  });
});
