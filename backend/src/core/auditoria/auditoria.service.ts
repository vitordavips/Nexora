import type { Prisma } from '@prisma/client';

const CAMPOS_SECRETOS = new Set(['senha', 'senhaHash', 'novaSenha', 'senhaAtual', 'tokenHash']);

export interface RegistroAuditoria {
  usuarioId?: number | null;
  entidade: string;
  entidadeId: string | number;
  /** CRIAR | ATUALIZAR | DESATIVAR | LOGIN | LOGIN_FALHA | LOGOUT | ... */
  acao: string;
  antes?: unknown;
  depois?: unknown;
  ip?: string | null;
}

/** Converte para JSON puro e remove campos secretos em qualquer nível. */
export function limparParaAuditoria(valor: unknown): Prisma.InputJsonValue | undefined {
  if (valor === undefined || valor === null) return undefined;
  return JSON.parse(
    JSON.stringify(valor, (chave, v) => (CAMPOS_SECRETOS.has(chave) ? undefined : v)),
  ) as Prisma.InputJsonValue;
}

/** Aceita o client normal ou o client de uma transação. */
export async function registrarAuditoria(
  db: Prisma.TransactionClient,
  r: RegistroAuditoria,
): Promise<void> {
  const antes = limparParaAuditoria(r.antes);
  const depois = limparParaAuditoria(r.depois);
  await db.auditoria.create({
    data: {
      usuarioId: r.usuarioId ?? null,
      entidade: r.entidade,
      entidadeId: String(r.entidadeId),
      acao: r.acao,
      ...(antes !== undefined && { antes }),
      ...(depois !== undefined && { depois }),
      ip: r.ip ?? null,
    },
  });
}
