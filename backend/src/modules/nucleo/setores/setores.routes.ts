import { Router, type RequestHandler } from 'express';
import {
  setorAtualizarSchema,
  setorCriarSchema,
  type SetorAtualizarInput,
  type SetorCriarInput,
} from '@nexora/shared';
import { naoAutenticado } from '../../../core/errors';
import { exigirModulo } from '../../../core/middlewares/rbac';
import { ipDe, lerId, validarCorpo } from '../../../core/middlewares/validar';
import type { SetoresService } from './setores.service';

export function criarSetoresRouter(deps: {
  service: SetoresService;
  autenticar: RequestHandler;
}): Router {
  const { service, autenticar } = deps;
  const router = Router();

  router.use(autenticar);

  const ator = (req: Parameters<RequestHandler>[0]) => {
    if (!req.usuario) throw naoAutenticado();
    return req.usuario;
  };

  // Leitura liberada a qualquer usuário autenticado (usada em seletores de outros módulos).
  router.get('/', async (req, res) => {
    res.json(await service.listar(req.query['ativos'] === 'true'));
  });

  router.post('/', exigirModulo('admin'), validarCorpo(setorCriarSchema), async (req, res) => {
    res.status(201).json(await service.criar(req.body as SetorCriarInput, ator(req), ipDe(req)));
  });

  router.patch(
    '/:id',
    exigirModulo('admin'),
    validarCorpo(setorAtualizarSchema),
    async (req, res) => {
      res.json(
        await service.atualizar(lerId(req), req.body as SetorAtualizarInput, ator(req), ipDe(req)),
      );
    },
  );

  return router;
}
