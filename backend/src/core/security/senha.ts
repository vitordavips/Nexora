import { hash, verify } from '@node-rs/argon2';

/** Hash argon2id (parâmetros padrão da biblioteca seguem a recomendação da OWASP). */
export function hashSenha(senha: string): Promise<string> {
  return hash(senha);
}

/** Retorna false (nunca lança) se o hash for inválido ou a senha não conferir. */
export async function verificarSenha(hashArmazenado: string, senha: string): Promise<boolean> {
  try {
    return await verify(hashArmazenado, senha);
  } catch {
    return false;
  }
}
