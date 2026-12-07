import type { PrismaClient } from '@prisma/client';
import type { SetorAtualizarInput, SetorCriarInput, SetorDto, UsuarioSessao } from '@nexora/shared';
import { registrarAuditoria } from '../../../core/auditoria/auditoria.service';
import { conflito, ehViolacaoUnica, naoEncontrado } from '../../../core/errors';

const paraDto = (s: { id: number; codigo: string; nome: string; ativo: boolean }): SetorDto => ({
  id: s.id,
  codigo: s.codigo,
  nome: s.nome,
  ativo: s.ativo,
});

export function criarSetoresService(db: PrismaClient) {
  async function listar(apenasAtivos = false): Promise<SetorDto[]> {
    const setores = await db.setor.findMany({
      where: apenasAtivos ? { ativo: true } : {},
      orderBy: { nome: 'asc' },
    });
    return setores.map(paraDto);
  }

  async function criar(
    input: SetorCriarInput,
    ator: UsuarioSessao,
    ip: string | null,
  ): Promise<SetorDto> {
    try {
      return await db.$transaction(async (tx) => {
        const dto = paraDto(await tx.setor.create({ data: input }));
        await registrarAuditoria(tx, {
          usuarioId: ator.id,
          entidade: 'Setor',
          entidadeId: dto.id,
          acao: 'CRIAR',
          depois: dto,
          ip,
        });
        return dto;
      });
    } catch (e) {
      if (ehViolacaoUnica(e)) throw conflito('Código de setor já cadastrado', 'CODIGO_DUPLICADO');
      throw e;
    }
  }

  async function atualizar(
    id: number,
    input: SetorAtualizarInput,
    ator: UsuarioSessao,
    ip: string | null,
  ): Promise<SetorDto> {
    const atual = await db.setor.findUnique({ where: { id } });
    if (!atual) throw naoEncontrado('Setor');

    return db.$transaction(async (tx) => {
      const depois = paraDto(await tx.setor.update({ where: { id }, data: input }));
      const acao =
        input.ativo === false && atual.ativo
          ? 'DESATIVAR'
          : input.ativo === true && !atual.ativo
            ? 'REATIVAR'
            : 'ATUALIZAR';
      await registrarAuditoria(tx, {
        usuarioId: ator.id,
        entidade: 'Setor',
        entidadeId: id,
        acao,
        antes: paraDto(atual),
        depois,
        ip,
      });
      return depois;
    });
  }

  return { listar, criar, atualizar };
}

export type SetoresService = ReturnType<typeof criarSetoresService>;
