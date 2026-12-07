import type { RequestHandler, Request } from 'express';
import type { ZodType } from 'zod';
import { requisicaoInvalida } from '../errors';

/** Valida e substitui `req.body` pelo resultado tipado/normalizado do schema. */
export function validarCorpo(schema: ZodType): RequestHandler {
  return (req, _res, next) => {
    const r = schema.safeParse(req.body);
    if (!r.success) {
      const detalhes = r.error.issues.map((i) => ({
        campo: i.path.join('.'),
        mensagem: i.message,
      }));
      const erro = requisicaoInvalida('Dados inválidos', 'VALIDACAO');
      (erro as Error & { detalhes?: unknown }).detalhes = detalhes;
      throw erro;
    }
    req.body = r.data;
    next();
  };
}

/** Lê `:id` como inteiro positivo ou lança 400. */
export function lerId(req: Request, nome = 'id'): number {
  const valor = Number(req.params[nome]);
  if (!Number.isInteger(valor) || valor <= 0) throw requisicaoInvalida('Identificador inválido');
  return valor;
}

/** IP do cliente para auditoria (respeita `trust proxy`). */
export function ipDe(req: Request): string | null {
  return req.ip ?? null;
}
