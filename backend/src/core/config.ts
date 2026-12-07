import { config as carregarEnv } from 'dotenv';
import { resolve } from 'node:path';
import { z } from 'zod';

// Mensagens padrão de validação em português (as personalizadas nos schemas prevalecem).
// Fica no backend para o frontend não carregar o locale inteiro do Zod.
z.config(z.locales.pt());

// .env na raiz do repositório (cwd = backend/) e, depois, um .env local opcional.
// Variáveis já definidas no ambiente (Docker, CI) nunca são sobrescritas.
carregarEnv({ path: resolve(process.cwd(), '../.env'), quiet: true });
carregarEnv({ quiet: true });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL é obrigatória'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET deve ter no mínimo 32 caracteres'),
  JWT_ACCESS_TTL_SECONDS: z.coerce.number().int().positive().default(900),
  REFRESH_TTL_DAYS: z.coerce.number().int().positive().default(7),
  CORS_ORIGIN: z.string().default('http://localhost:4200'),
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
});

export type Env = z.infer<typeof envSchema>;

function lerEnv(): Env {
  const resultado = envSchema.safeParse(process.env);
  if (!resultado.success) {
    const problemas = resultado.error.issues
      .map((i) => `  - ${i.path.join('.')}: ${i.message}`)
      .join('\n');
    throw new Error(`Configuração de ambiente inválida:\n${problemas}`);
  }
  return resultado.data;
}

export const env: Env = lerEnv();
