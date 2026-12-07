import type { RequestHandler } from 'express';
import type { PrismaClient } from '@prisma/client';
import { naoAutenticado } from '../errors';
import { verificarAccessToken } from '../security/tokens';

/**
 * Valida o JWT e recarrega o usuário do banco a cada requisição, então
 * desativação e troca de perfil valem imediatamente (sem esperar o token expirar).
 */
export function criarAutenticar(db: PrismaClient): RequestHandler {
  return async (req, _res, next) => {
    const cabecalho = req.headers.authorization;
    if (!cabecalho?.startsWith('Bearer ')) throw naoAutenticado();

    const payload = verificarAccessToken(cabecalho.slice(7));
    if (!payload) throw naoAutenticado('Sessão inválida ou expirada');

    const usuario = await db.usuario.findUnique({
      where: { id: payload.sub },
      select: { id: true, nome: true, email: true, perfil: true, setorId: true, ativo: true },
    });
    if (!usuario?.ativo) throw naoAutenticado('Sessão inválida ou expirada');

    const { ativo: _ativo, ...sessao } = usuario;
    req.usuario = sessao;
    next();
  };
}
