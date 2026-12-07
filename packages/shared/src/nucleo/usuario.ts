import { z } from 'zod';
import { emailSchema, senhaSchema } from './auth';
import { perfilSchema, type Perfil } from './perfil';

const nomeSchema = z.string().trim().min(2, 'Informe o nome').max(120);

export const usuarioCriarSchema = z.object({
  nome: nomeSchema,
  email: emailSchema,
  perfil: perfilSchema,
  setorId: z.number().int().positive().nullable().default(null),
  senha: senhaSchema,
});
export type UsuarioCriarInput = z.infer<typeof usuarioCriarSchema>;

export const usuarioAtualizarSchema = z
  .object({
    nome: nomeSchema,
    email: emailSchema,
    perfil: perfilSchema,
    setorId: z.number().int().positive().nullable(),
    ativo: z.boolean(),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Informe ao menos um campo');
export type UsuarioAtualizarInput = z.infer<typeof usuarioAtualizarSchema>;

export const redefinirSenhaSchema = z.object({ novaSenha: senhaSchema });
export type RedefinirSenhaInput = z.infer<typeof redefinirSenhaSchema>;

export interface UsuarioDto {
  id: number;
  nome: string;
  email: string;
  perfil: Perfil;
  setorId: number | null;
  setorNome: string | null;
  ativo: boolean;
  criadoEm: string;
}
