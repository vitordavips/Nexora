import { createHash, randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { perfilSchema, type Perfil } from '@nexora/shared';
import { env } from '../config';

export interface AccessPayload {
  sub: number;
  perfil: Perfil;
}

export function assinarAccessToken(payload: AccessPayload): string {
  return jwt.sign({ perfil: payload.perfil }, env.JWT_SECRET, {
    subject: String(payload.sub),
    expiresIn: env.JWT_ACCESS_TTL_SECONDS,
    algorithm: 'HS256',
  });
}

/** Retorna o payload ou null se o token for inválido/expirado. */
export function verificarAccessToken(token: string): AccessPayload | null {
  try {
    const dec = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
    if (typeof dec === 'string' || !dec.sub) return null;
    const id = Number(dec.sub);
    const perfil = perfilSchema.safeParse(dec['perfil']);
    if (!Number.isInteger(id) || !perfil.success) return null;
    return { sub: id, perfil: perfil.data };
  } catch {
    return null;
  }
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/** Token opaco aleatório; só o hash vai para o banco. */
export function gerarRefreshToken(): { token: string; hash: string } {
  const token = randomBytes(48).toString('base64url');
  return { token, hash: hashToken(token) };
}
