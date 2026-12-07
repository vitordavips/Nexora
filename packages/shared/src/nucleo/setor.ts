import { z } from 'zod';

const nomeSchema = z.string().trim().min(2, 'Informe o nome').max(120);

export const setorCriarSchema = z.object({
  /** Código do centro de custo, ex.: "PROD-SMT". */
  codigo: z
    .string()
    .trim()
    .toUpperCase()
    .min(2, 'Informe o código')
    .max(30)
    .regex(/^[A-Z0-9_-]+$/, 'Use apenas letras, números, "-" e "_"'),
  nome: nomeSchema,
});
export type SetorCriarInput = z.infer<typeof setorCriarSchema>;

export const setorAtualizarSchema = z
  .object({ nome: nomeSchema, ativo: z.boolean() })
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Informe ao menos um campo');
export type SetorAtualizarInput = z.infer<typeof setorAtualizarSchema>;

export interface SetorDto {
  id: number;
  codigo: string;
  nome: string;
  ativo: boolean;
}
