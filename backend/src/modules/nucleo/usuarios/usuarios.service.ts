import type { PrismaClient } from '@prisma/client';
import type {
  UsuarioAtualizarInput,
  UsuarioCriarInput,
  UsuarioDto,
  UsuarioSessao,
} from '@nexora/shared';
import { registrarAuditoria } from '../../../core/auditoria/auditoria.service';
import { conflito, ehViolacaoUnica, naoEncontrado, requisicaoInvalida } from '../../../core/errors';
import { hashSenha } from '../../../core/security/senha';

const incluirSetor = { setor: { select: { nome: true } } } as const;

type UsuarioComSetor = {
  id: number;
  nome: string;
  email: string;
  perfil: UsuarioDto['perfil'];
  setorId: number | null;
  ativo: boolean;
  criadoEm: Date;
  setor: { nome: string } | null;
};

export const paraUsuarioDto = (u: UsuarioComSetor): UsuarioDto => ({
  id: u.id,
  nome: u.nome,
  email: u.email,
  perfil: u.perfil,
  setorId: u.setorId,
  setorNome: u.setor?.nome ?? null,
  ativo: u.ativo,
  criadoEm: u.criadoEm.toISOString(),
});

export interface FiltroUsuarios {
  busca?: string;
  ativo?: boolean;
}

export function criarUsuariosService(db: PrismaClient) {
  async function exigirSetorAtivo(setorId: number | null | undefined): Promise<void> {
    if (setorId == null) return;
    const setor = await db.setor.findUnique({ where: { id: setorId }, select: { ativo: true } });
    if (!setor?.ativo) throw requisicaoInvalida('Setor inexistente ou inativo', 'SETOR_INVALIDO');
  }

  async function listar(filtro: FiltroUsuarios = {}): Promise<UsuarioDto[]> {
    const busca = filtro.busca?.trim();
    const usuarios = await db.usuario.findMany({
      where: {
        ...(filtro.ativo !== undefined && { ativo: filtro.ativo }),
        ...(busca && { OR: [{ nome: { contains: busca } }, { email: { contains: busca } }] }),
      },
      include: incluirSetor,
      orderBy: { nome: 'asc' },
    });
    return usuarios.map(paraUsuarioDto);
  }

  async function obter(id: number): Promise<UsuarioDto> {
    const u = await db.usuario.findUnique({ where: { id }, include: incluirSetor });
    if (!u) throw naoEncontrado('Usuário');
    return paraUsuarioDto(u);
  }

  async function criar(
    input: UsuarioCriarInput,
    ator: UsuarioSessao,
    ip: string | null,
  ): Promise<UsuarioDto> {
    await exigirSetorAtivo(input.setorId);
    const senhaHash = await hashSenha(input.senha);
    try {
      return await db.$transaction(async (tx) => {
        const criado = await tx.usuario.create({
          data: {
            nome: input.nome,
            email: input.email,
            perfil: input.perfil,
            setorId: input.setorId,
            senhaHash,
          },
          include: incluirSetor,
        });
        const dto = paraUsuarioDto(criado);
        await registrarAuditoria(tx, {
          usuarioId: ator.id,
          entidade: 'Usuario',
          entidadeId: dto.id,
          acao: 'CRIAR',
          depois: dto,
          ip,
        });
        return dto;
      });
    } catch (e) {
      if (ehViolacaoUnica(e)) throw conflito('E-mail já cadastrado', 'EMAIL_DUPLICADO');
      throw e;
    }
  }

  async function atualizar(
    id: number,
    input: UsuarioAtualizarInput,
    ator: UsuarioSessao,
    ip: string | null,
  ): Promise<UsuarioDto> {
    const atual = await db.usuario.findUnique({ where: { id }, include: incluirSetor });
    if (!atual) throw naoEncontrado('Usuário');

    // Impede que o gerente se tranque para fora do sistema.
    const mudaPerfil = input.perfil !== undefined && input.perfil !== atual.perfil;
    if (id === ator.id && (input.ativo === false || mudaPerfil)) {
      throw requisicaoInvalida(
        'Você não pode desativar nem alterar o próprio perfil',
        'AUTO_BLOQUEIO',
      );
    }
    if (input.setorId !== undefined) await exigirSetorAtivo(input.setorId);

    const antes = paraUsuarioDto(atual);
    try {
      return await db.$transaction(async (tx) => {
        const atualizado = await tx.usuario.update({
          where: { id },
          data: input,
          include: incluirSetor,
        });
        if (input.ativo === false) {
          await tx.refreshToken.updateMany({
            where: { usuarioId: id, revogadoEm: null },
            data: { revogadoEm: new Date() },
          });
        }
        const depois = paraUsuarioDto(atualizado);
        const acao =
          input.ativo === false && atual.ativo
            ? 'DESATIVAR'
            : input.ativo === true && !atual.ativo
              ? 'REATIVAR'
              : 'ATUALIZAR';
        await registrarAuditoria(tx, {
          usuarioId: ator.id,
          entidade: 'Usuario',
          entidadeId: id,
          acao,
          antes,
          depois,
          ip,
        });
        return depois;
      });
    } catch (e) {
      if (ehViolacaoUnica(e)) throw conflito('E-mail já cadastrado', 'EMAIL_DUPLICADO');
      throw e;
    }
  }

  /** Redefinição feita pelo administrador: encerra sessões e destrava a conta. */
  async function redefinirSenha(
    id: number,
    novaSenha: string,
    ator: UsuarioSessao,
    ip: string | null,
  ): Promise<void> {
    const existe = await db.usuario.findUnique({ where: { id }, select: { id: true } });
    if (!existe) throw naoEncontrado('Usuário');

    const senhaHash = await hashSenha(novaSenha);
    await db.$transaction(async (tx) => {
      await tx.usuario.update({
        where: { id },
        data: { senhaHash, tentativasFalhas: 0, bloqueadoAte: null },
      });
      await tx.refreshToken.updateMany({
        where: { usuarioId: id, revogadoEm: null },
        data: { revogadoEm: new Date() },
      });
      await registrarAuditoria(tx, {
        usuarioId: ator.id,
        entidade: 'Usuario',
        entidadeId: id,
        acao: 'REDEFINIR_SENHA',
        ip,
      });
    });
  }

  return { listar, obter, criar, atualizar, redefinirSenha };
}

export type UsuariosService = ReturnType<typeof criarUsuariosService>;
