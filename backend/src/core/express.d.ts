import type { UsuarioSessao } from '@nexora/shared';

declare global {
  namespace Express {
    interface Request {
      /** Preenchido pelo middleware `autenticar`. */
      usuario?: UsuarioSessao;
    }
  }
}

export {};
