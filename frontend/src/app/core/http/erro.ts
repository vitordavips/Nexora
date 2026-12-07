import { HttpErrorResponse } from '@angular/common/http';

/** Extrai a mensagem do formato `{ erro: { mensagem } }` devolvido pela API. */
export function mensagemDeErro(
  e: unknown,
  padrao = 'Não foi possível concluir a operação.',
): string {
  if (e instanceof HttpErrorResponse) {
    if (e.status === 0) return 'Sem conexão com o servidor.';
    const msg = (e.error as { erro?: { mensagem?: string } } | null)?.erro?.mensagem;
    if (msg) return msg;
  }
  return padrao;
}
