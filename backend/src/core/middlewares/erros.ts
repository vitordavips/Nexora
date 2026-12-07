import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError } from '../errors';

export const rotaNaoEncontrada: RequestHandler = (_req, res) => {
  res.status(404).json({ erro: { codigo: 'NAO_ENCONTRADO', mensagem: 'Rota não encontrada' } });
};

export const tratarErros: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    const detalhes = (err as AppError & { detalhes?: unknown }).detalhes;
    res.status(err.status).json({
      erro: {
        codigo: err.codigo ?? 'ERRO',
        mensagem: err.message,
        ...(detalhes ? { detalhes } : {}),
      },
    });
    return;
  }

  // JSON malformado no corpo da requisição.
  if (err instanceof SyntaxError && 'body' in err) {
    res
      .status(400)
      .json({ erro: { codigo: 'JSON_INVALIDO', mensagem: 'Corpo da requisição inválido' } });
    return;
  }

  // Nunca vaza detalhe interno ao cliente.
  console.error('[erro-interno]', err);
  res.status(500).json({ erro: { codigo: 'ERRO_INTERNO', mensagem: 'Erro interno do servidor' } });
};
