import type { PrismaClient } from '@prisma/client';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { hashSenha } from '../../../core/security/senha';
import { BLOQUEIO_MINUTOS, MAX_TENTATIVAS, criarAuthService } from './auth.service';

type Linha = Record<string, any>;

/** Banco em memória com só o que o AuthService usa. */
function criarDbFalso(usuarios: Linha[]) {
  const tokens: Linha[] = [];
  const auditorias: Linha[] = [];
  const confere = (linha: Linha, where: Linha) =>
    Object.entries(where).every(([k, v]) => linha[k] === v);

  const db = {
    usuario: {
      findUnique: async ({ where }: { where: Linha }) =>
        usuarios.find((u) => confere(u, where)) ?? null,
      update: async ({ where, data }: { where: Linha; data: Linha }) => {
        const u = usuarios.find((x) => confere(x, where))!;
        for (const [k, v] of Object.entries(data)) {
          u[k] = v && typeof v === 'object' && 'increment' in v ? u[k] + v.increment : v;
        }
        return u;
      },
    },
    refreshToken: {
      create: async ({ data }: { data: Linha }) => {
        tokens.push({ id: tokens.length + 1, revogadoEm: null, ...data });
      },
      findUnique: async ({ where }: { where: Linha }) => {
        const t = tokens.find((x) => confere(x, where));
        return t ? { ...t, usuario: usuarios.find((u) => u.id === t.usuarioId) } : null;
      },
      updateMany: async ({ where, data }: { where: Linha; data: Linha }) => {
        const alvo = tokens.filter((t) => confere(t, where));
        alvo.forEach((t) => Object.assign(t, data));
        return { count: alvo.length };
      },
    },
    auditoria: { create: async ({ data }: { data: Linha }) => void auditorias.push(data) },
    $transaction: async (fn: (tx: unknown) => unknown) => fn(db),
  };
  return { db: db as unknown as PrismaClient, tokens, auditorias, usuarios };
}

const SENHA = 'senha-valida-123';
let hash: string;
beforeAll(async () => {
  hash = await hashSenha(SENHA);
});

function cenario() {
  let agora = new Date('2026-03-10T12:00:00Z');
  const base = {
    id: 1,
    nome: 'Ana',
    email: 'ana@empresa.com',
    senhaHash: hash,
    perfil: 'COORD_RH',
    setorId: null,
    ativo: true,
    tentativasFalhas: 0,
    bloqueadoAte: null,
  };
  const fake = criarDbFalso([base]);
  const service = criarAuthService(fake.db, () => agora);
  return {
    ...fake,
    service,
    avancar: (min: number) => void (agora = new Date(agora.getTime() + min * 60_000)),
  };
}

describe('AuthService.login', () => {
  let c: ReturnType<typeof cenario>;
  beforeEach(() => void (c = cenario()));

  it('emite tokens, grava refresh (só o hash) e audita', async () => {
    const s = await c.service.login({ email: 'ana@empresa.com', senha: SENHA }, '10.0.0.1');
    expect(s.usuario).toMatchObject({ id: 1, perfil: 'COORD_RH' });
    expect(s.usuario).not.toHaveProperty('senhaHash');
    expect(c.tokens).toHaveLength(1);
    expect(c.tokens[0]!.tokenHash).not.toBe(s.refreshToken);
    expect(c.auditorias.at(-1)).toMatchObject({ acao: 'LOGIN', ip: '10.0.0.1' });
  });

  it('e-mail inexistente e usuário inativo dão a mesma resposta genérica', async () => {
    await expect(c.service.login({ email: 'x@y.com', senha: SENHA }, null)).rejects.toMatchObject({
      status: 401,
      codigo: 'CREDENCIAIS_INVALIDAS',
    });
    c.usuarios[0]!['ativo'] = false;
    await expect(
      c.service.login({ email: 'ana@empresa.com', senha: SENHA }, null),
    ).rejects.toMatchObject({ status: 401, codigo: 'CREDENCIAIS_INVALIDAS' });
  });

  it('bloqueia a conta após tentativas inválidas, mesmo com a senha certa, até o prazo', async () => {
    for (let i = 0; i < MAX_TENTATIVAS; i++) {
      await expect(
        c.service.login({ email: 'ana@empresa.com', senha: 'errada-errada-1' }, null),
      ).rejects.toMatchObject({ status: 401 });
    }
    await expect(
      c.service.login({ email: 'ana@empresa.com', senha: SENHA }, null),
    ).rejects.toMatchObject({ status: 423, codigo: 'CONTA_BLOQUEADA' });

    c.avancar(BLOQUEIO_MINUTOS + 1);
    const s = await c.service.login({ email: 'ana@empresa.com', senha: SENHA }, null);
    expect(s.accessToken).toBeTruthy();
    expect(c.usuarios[0]).toMatchObject({ tentativasFalhas: 0, bloqueadoAte: null });
  });

  it('login correto zera o contador de falhas', async () => {
    await expect(
      c.service.login({ email: 'ana@empresa.com', senha: 'errada-errada-1' }, null),
    ).rejects.toBeTruthy();
    expect(c.usuarios[0]!['tentativasFalhas']).toBe(1);
    await c.service.login({ email: 'ana@empresa.com', senha: SENHA }, null);
    expect(c.usuarios[0]!['tentativasFalhas']).toBe(0);
  });
});

describe('AuthService.renovar', () => {
  it('rotaciona o refresh token e o antigo deixa de valer', async () => {
    const c = cenario();
    const s1 = await c.service.login({ email: 'ana@empresa.com', senha: SENHA }, null);
    const s2 = await c.service.renovar(s1.refreshToken, null);
    expect(s2.refreshToken).not.toBe(s1.refreshToken);
    expect(c.tokens.filter((t) => t['revogadoEm'] === null)).toHaveLength(1);
  });

  it('reuso de token revogado derruba todas as sessões do usuário', async () => {
    const c = cenario();
    const s1 = await c.service.login({ email: 'ana@empresa.com', senha: SENHA }, null);
    const s2 = await c.service.renovar(s1.refreshToken, null);

    await expect(c.service.renovar(s1.refreshToken, null)).rejects.toMatchObject({ status: 401 });
    expect(c.tokens.every((t) => t['revogadoEm'] !== null)).toBe(true);
    await expect(c.service.renovar(s2.refreshToken, null)).rejects.toMatchObject({ status: 401 });
    expect(c.auditorias.some((a) => a['acao'] === 'REFRESH_REUSO')).toBe(true);
  });

  it('rejeita token ausente, desconhecido, expirado ou de usuário inativo', async () => {
    const c = cenario();
    await expect(c.service.renovar(undefined, null)).rejects.toMatchObject({ status: 401 });
    await expect(c.service.renovar('desconhecido', null)).rejects.toMatchObject({ status: 401 });

    const s = await c.service.login({ email: 'ana@empresa.com', senha: SENHA }, null);
    c.usuarios[0]!['ativo'] = false;
    await expect(c.service.renovar(s.refreshToken, null)).rejects.toMatchObject({ status: 401 });

    c.usuarios[0]!['ativo'] = true;
    c.avancar(8 * 24 * 60);
    await expect(c.service.renovar(s.refreshToken, null)).rejects.toMatchObject({ status: 401 });
  });
});

describe('AuthService.sair e trocarSenha', () => {
  it('logout revoga o refresh token', async () => {
    const c = cenario();
    const s = await c.service.login({ email: 'ana@empresa.com', senha: SENHA }, null);
    await c.service.sair(s.refreshToken, null);
    await expect(c.service.renovar(s.refreshToken, null)).rejects.toMatchObject({ status: 401 });
  });

  it('troca de senha exige a atual, encerra sessões e a nova senha passa a valer', async () => {
    const c = cenario();
    const s = await c.service.login({ email: 'ana@empresa.com', senha: SENHA }, null);

    await expect(
      c.service.trocarSenha(
        1,
        { senhaAtual: 'errada-errada-1', novaSenha: 'nova-senha-456' },
        null,
      ),
    ).rejects.toMatchObject({ codigo: 'SENHA_ATUAL_INCORRETA' });
    await expect(
      c.service.trocarSenha(1, { senhaAtual: SENHA, novaSenha: SENHA }, null),
    ).rejects.toMatchObject({ codigo: 'SENHA_REPETIDA' });

    await c.service.trocarSenha(1, { senhaAtual: SENHA, novaSenha: 'nova-senha-456' }, null);
    await expect(c.service.renovar(s.refreshToken, null)).rejects.toMatchObject({ status: 401 });
    await expect(
      c.service.login({ email: 'ana@empresa.com', senha: SENHA }, null),
    ).rejects.toMatchObject({ status: 401 });
    await expect(
      c.service.login({ email: 'ana@empresa.com', senha: 'nova-senha-456' }, null),
    ).resolves.toBeTruthy();
  });
});
