import { Router, type RequestHandler } from 'express';
import {
  redefinirSenhaSchema,
  usuarioAtualizarSchema,
  usuarioCriarSchema,
  type RedefinirSenhaInput,
  type UsuarioAtualizarInput,
  type UsuarioCriarInput,
} from '@nexora/shared';
import { naoAutenticado } from '../../../core/errors';
import { exigirModulo } from '../../../core/middlewares/rbac';
import { ipDe, lerId, validarCorpo } from '../../../core/middlewares/validar';
import type { UsuariosService } from './usuarios.service';

export function criarUsuariosRouter(deps: {
  service: UsuariosService;
  autenticar: RequestHandler;
}): Router {
  const { service, autenticar } = deps;
  const router = Router();

  // Gestão de usuários é exclusiva do módulo "admin" (gerente administrativo).
  router.use(autenticar, exigirModulo('admin'));

  const ator = (req: Parameters<RequestHandler>[0]) => {
    if (!req.usuario) throw naoAutenticado();
    return req.usuario;
  };

  router.get('/', async (req, res) => {
    const busca = typeof req.query['busca'] === 'string' ? req.query['busca'] : undefined;
    const ativoQ = req.query['ativo'];
    const ativo = ativoQ === 'true' ? true : ativoQ === 'false' ? false : undefined;
    res.json(
      await service.listar({ ...(busca && { busca }), ...(ativo !== undefined && { ativo }) }),
    );
  });

  router.get('/:id', async (req, res) => {
    res.json(await service.obter(lerId(req)));
  });

  router.post('/', validarCorpo(usuarioCriarSchema), async (req, res) => {
    const criado = await service.criar(req.body as UsuarioCriarInput, ator(req), ipDe(req));
    res.status(201).json(criado);
  });

  router.patch('/:id', validarCorpo(usuarioAtualizarSchema), async (req, res) => {
    res.json(
      await service.atualizar(lerId(req), req.body as UsuarioAtualizarInput, ator(req), ipDe(req)),
    );
  });

  router.post('/:id/redefinir-senha', validarCorpo(redefinirSenhaSchema), async (req, res) => {
    const { novaSenha } = req.body as RedefinirSenhaInput;
    await service.redefinirSenha(lerId(req), novaSenha, ator(req), ipDe(req));
    res.status(204).end();
  });

  return router;
}
