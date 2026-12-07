import { z } from 'zod';
import { perfilSchema } from './perfil';

export const MIN_SENHA = 10;

export const senhaSchema = z
  .string()
  .min(MIN_SENHA, `A senha deve ter no mínimo ${MIN_SENHA} caracteres`)
  .max(128, 'A senha deve ter no máximo 128 caracteres')
  .regex(/[A-Za-z]/, 'A senha deve conter ao menos uma letra')
  .regex(/\d/, 'A senha deve conter ao menos um número');

export const emailSchema = z
  .email('E-mail inválido')
  .max(160)
  .transform((v) => v.trim().toLowerCase());

export const loginSchema = z.object({
  email: emailSchema,
  senha: z.string().min(1, 'Informe a senha').max(128),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const trocarSenhaSchema = z.object({
  senhaAtual: z.string().min(1, 'Informe a senha atual').max(128),
  novaSenha: senhaSchema,
});
export type TrocarSenhaInput = z.infer<typeof trocarSenhaSchema>;

/** Dados do usuário que trafegam para o cliente. Nunca inclui hash de senha. */
export const usuarioSessaoSchema = z.object({
  id: z.number().int(),
  nome: z.string(),
  email: z.string(),
  perfil: perfilSchema,
  setorId: z.number().int().nullable(),
});
export type UsuarioSessao = z.infer<typeof usuarioSessaoSchema>;

export interface LoginResposta {
  accessToken: string;
  usuario: UsuarioSessao;
}
