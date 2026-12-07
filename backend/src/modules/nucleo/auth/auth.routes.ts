import { Router, type RequestHandler, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import {
  loginSchema,
  trocarSenhaSchema,
  type LoginInput,
  type TrocarSenhaInput,
} from '@nexora/shared';
import { env } from '../../../core/config';
import { naoAutenticado } from '../../../core/errors';
import { ipDe, validarCorpo } from '../../../core/middlewares/validar';
import type { AuthService, Sessao } from './auth.service';

export const COOKIE_REFRESH = 'nexora_rt';

const opcoesCookie = {
  httpOnly: true,
  secure: env.COOKIE_SECURE,
  sameSite: 'strict',
  // O cookie só viaja para as rotas de autenticação.
  path: '/api/auth',
} as const;

function enviarSessao(res: Response, sessao: Sessao): void {
  res.cookie(COOKIE_REFRESH, sessao.refreshToken, {
    ...opcoesCookie,
    maxAge: env.REFRESH_TTL_DAYS * 86_400_000,
  });
  res.json({ accessToken: sessao.accessToken, usuario: sessao.usuario });
}

export function criarAuthRouter(deps: {
  service: AuthService;
  autenticar: RequestHandler;
}): Router {
  const { service, autenticar } = deps;
  const router = Router();

  // Segunda barreira, além do bloqueio por conta: limita por IP.
  const limiteLogin = rateLimit({
    windowMs: 15 * 60_000,
    limit: env.NODE_ENV === 'test' ? 1000 : 30,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
      erro: { codigo: 'MUITAS_TENTATIVAS', mensagem: 'Muitas tentativas. Aguarde alguns minutos.' },
    },
  });

  router.post('/login', limiteLogin, validarCorpo(loginSchema), async (req, res) => {
    const sessao = await service.login(req.body as LoginInput, ipDe(req));
    enviarSessao(res, sessao);
  });

  router.post('/refresh', async (req, res) => {
    const token = req.cookies?.[COOKIE_REFRESH] as string | undefined;
    try {
      enviarSessao(res, await service.renovar(token, ipDe(req)));
    } catch (e) {
      res.clearCookie(COOKIE_REFRESH, opcoesCookie);
      throw e;
    }
  });

  router.post('/logout', async (req, res) => {
    await service.sair(req.cookies?.[COOKIE_REFRESH] as string | undefined, ipDe(req));
    res.clearCookie(COOKIE_REFRESH, opcoesCookie);
    res.status(204).end();
  });

  router.get('/me', autenticar, (req, res) => {
    if (!req.usuario) throw naoAutenticado();
    res.json({ usuario: req.usuario });
  });

  router.post('/trocar-senha', autenticar, validarCorpo(trocarSenhaSchema), async (req, res) => {
    if (!req.usuario) throw naoAutenticado();
    await service.trocarSenha(req.usuario.id, req.body as TrocarSenhaInput, ipDe(req));
    res.clearCookie(COOKIE_REFRESH, opcoesCookie);
    res.status(204).end();
  });

  return router;
}
