import { Prisma } from '@prisma/client';

/** Erro de negócio com status HTTP. A mensagem é segura para chegar ao cliente. */
export class AppError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly codigo?: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const requisicaoInvalida = (msg: string, codigo?: string) => new AppError(400, msg, codigo);
export const naoAutenticado = (msg = 'Não autenticado') =>
  new AppError(401, msg, 'NAO_AUTENTICADO');
export const proibido = (msg = 'Sem permissão para esta ação') =>
  new AppError(403, msg, 'PROIBIDO');
export const naoEncontrado = (recurso: string) =>
  new AppError(404, `${recurso} não encontrado`, 'NAO_ENCONTRADO');
export const conflito = (msg: string, codigo?: string) => new AppError(409, msg, codigo);

/** Violação de unicidade do Prisma (P2002). */
export function ehViolacaoUnica(e: unknown): boolean {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002';
}
