import { Prisma, type PrismaClient } from '@prisma/client';
import type { UsuarioSessao } from '@nexora/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { criarUsuariosService } from './usuarios.service';

const ator: UsuarioSessao = {
  id: 1,
  nome: 'Gerente',
  email: 'g@empresa.com',
  perfil: 'GERENTE_ADM',
  setorId: null,
};

const linha = (extra: Record<string, unknown> = {}) => ({
  id: 2,
  nome: 'Bia',
  email: 'bia@empresa.com',
  perfil: 'COORD_RH',
  setorId: null,
  ativo: true,
  criadoEm: new Date('2026-01-01T00:00:00Z'),
  setor: null,
  ...extra,
});

function montar() {
  const db = {
    usuario: { findUnique: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn() },
    setor: { findUnique: vi.fn() },
    refreshToken: { updateMany: vi.fn() },
    auditoria: { create: vi.fn() },
    $transaction: vi.fn(),
  };
  db.$transaction.mockImplementation(async (fn: (tx: unknown) => unknown) => fn(db));
  return { db, service: criarUsuariosService(db as unknown as PrismaClient) };
}

describe('UsuariosService', () => {
  let m: ReturnType<typeof montar>;
  beforeEach(() => void (m = montar()));

  it('criar: grava hash (nunca a senha), audita sem segredo e devolve DTO sem hash', async () => {
    m.db.usuario.create.mockResolvedValue(linha());
    const dto = await m.service.criar(
      {
        nome: 'Bia',
        email: 'bia@empresa.com',
        perfil: 'COORD_RH',
        setorId: null,
        senha: 'senha-valida-123',
      },
      ator,
      '1.1.1.1',
    );
    const dados = m.db.usuario.create.mock.calls[0]![0].data;
    expect(dados.senhaHash).toMatch(/^\$argon2id\$/);
    expect(dados).not.toHaveProperty('senha');
    expect(dto).not.toHaveProperty('senhaHash');
    expect(JSON.stringify(m.db.auditoria.create.mock.calls[0]![0])).not.toContain('argon2');
    expect(m.db.auditoria.create.mock.calls[0]![0].data).toMatchObject({
      acao: 'CRIAR',
      usuarioId: 1,
      ip: '1.1.1.1',
    });
  });

  it('criar: e-mail duplicado vira 409', async () => {
    m.db.usuario.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('dup', { code: 'P2002', clientVersion: 'x' }),
    );
    await expect(
      m.service.criar(
        {
          nome: 'Bia',
          email: 'bia@empresa.com',
          perfil: 'COORD_RH',
          setorId: null,
          senha: 'senha-valida-123',
        },
        ator,
        null,
      ),
    ).rejects.toMatchObject({ status: 409, codigo: 'EMAIL_DUPLICADO' });
  });

  it('criar: setor inexistente ou inativo é recusado', async () => {
    m.db.setor.findUnique.mockResolvedValue({ ativo: false });
    await expect(
      m.service.criar(
        {
          nome: 'Bia',
          email: 'bia@empresa.com',
          perfil: 'COORD_RH',
          setorId: 9,
          senha: 'senha-valida-123',
        },
        ator,
        null,
      ),
    ).rejects.toMatchObject({ codigo: 'SETOR_INVALIDO' });
    expect(m.db.usuario.create).not.toHaveBeenCalled();
  });

  it('atualizar: gerente não pode se desativar nem trocar o próprio perfil', async () => {
    m.db.usuario.findUnique.mockResolvedValue(linha({ id: 1, perfil: 'GERENTE_ADM' }));
    await expect(m.service.atualizar(1, { ativo: false }, ator, null)).rejects.toMatchObject({
      codigo: 'AUTO_BLOQUEIO',
    });
    await expect(m.service.atualizar(1, { perfil: 'DIRETOR' }, ator, null)).rejects.toMatchObject({
      codigo: 'AUTO_BLOQUEIO',
    });
    expect(m.db.usuario.update).not.toHaveBeenCalled();
  });

  it('atualizar: desativar outro usuário revoga as sessões e audita DESATIVAR', async () => {
    m.db.usuario.findUnique.mockResolvedValue(linha());
    m.db.usuario.update.mockResolvedValue(linha({ ativo: false }));
    const dto = await m.service.atualizar(2, { ativo: false }, ator, null);
    expect(dto.ativo).toBe(false);
    expect(m.db.refreshToken.updateMany).toHaveBeenCalledOnce();
    expect(m.db.auditoria.create.mock.calls[0]![0].data.acao).toBe('DESATIVAR');
  });

  it('atualizar/obter: usuário inexistente dá 404', async () => {
    m.db.usuario.findUnique.mockResolvedValue(null);
    await expect(m.service.atualizar(9, { nome: 'X Y' }, ator, null)).rejects.toMatchObject({
      status: 404,
    });
    await expect(m.service.obter(9)).rejects.toMatchObject({ status: 404 });
  });

  it('redefinirSenha: destrava a conta, revoga sessões e audita', async () => {
    m.db.usuario.findUnique.mockResolvedValue({ id: 2 });
    await m.service.redefinirSenha(2, 'nova-senha-456', ator, null);
    expect(m.db.usuario.update.mock.calls[0]![0].data).toMatchObject({
      tentativasFalhas: 0,
      bloqueadoAte: null,
    });
    expect(m.db.refreshToken.updateMany).toHaveBeenCalledOnce();
    expect(m.db.auditoria.create.mock.calls[0]![0].data.acao).toBe('REDEFINIR_SENHA');
  });
});
