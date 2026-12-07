import type { RequestHandler } from 'express';
import { perfilTemModulo, type Modulo, type Perfil } from '@nexora/shared';
import { naoAutenticado, proibido } from '../errors';

/** Exige que o perfil do usuário tenha acesso ao módulo (tabela ACESSO_MODULO). */
export function exigirModulo(modulo: Modulo): RequestHandler {
  return (req, _res, next) => {
    if (!req.usuario) throw naoAutenticado();
    if (!perfilTemModulo(req.usuario.perfil, modulo)) throw proibido();
    next();
  };
}

/** Exige um dos perfis listados. Use quando o módulo inteiro for amplo demais. */
export function exigirPerfil(...perfis: Perfil[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.usuario) throw naoAutenticado();
    if (!perfis.includes(req.usuario.perfil)) throw proibido();
    next();
  };
}
