import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import type { PrismaClient } from '@prisma/client';
import { env } from './core/config';
import { criarAutenticar } from './core/middlewares/auth';
import { rotaNaoEncontrada, tratarErros } from './core/middlewares/erros';
import { criarAuthRouter } from './modules/nucleo/auth/auth.routes';
import { criarAuthService } from './modules/nucleo/auth/auth.service';
import { criarSetoresRouter } from './modules/nucleo/setores/setores.routes';
import { criarSetoresService } from './modules/nucleo/setores/setores.service';
import { criarUsuariosRouter } from './modules/nucleo/usuarios/usuarios.routes';
import { criarUsuariosService } from './modules/nucleo/usuarios/usuarios.service';

export function criarApp(db: PrismaClient): Express {
  const app = express();
  app.disable('x-powered-by');
  // Atrás do nginx em produção: confia em 1 proxy para obter o IP real.
  if (env.NODE_ENV === 'production') app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  // Liveness (sem tocar no banco) e readiness (confere o MySQL).
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.get('/api/health/ready', async (_req, res) => {
    try {
      await db.$queryRaw`SELECT 1`;
      res.json({ status: 'ok' });
    } catch {
      res.status(503).json({ status: 'indisponivel' });
    }
  });

  const autenticar = criarAutenticar(db);

  app.use('/api/auth', criarAuthRouter({ service: criarAuthService(db), autenticar }));
  app.use('/api/usuarios', criarUsuariosRouter({ service: criarUsuariosService(db), autenticar }));
  app.use('/api/setores', criarSetoresRouter({ service: criarSetoresService(db), autenticar }));

  app.use(rotaNaoEncontrada);
  app.use(tratarErros);
  return app;
}
