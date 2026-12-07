import { PrismaClient } from '@prisma/client';
import { emailSchema, senhaSchema } from '@nexora/shared';
import { hashSenha } from '../src/core/security/senha';

/**
 * Cria o primeiro GERENTE_ADM a partir de SEED_ADMIN_* (sem senha fixa no código).
 * Não faz nada se já existir um gerente administrativo.
 */
async function main(): Promise<void> {
  const prisma = new PrismaClient();
  try {
    if (await prisma.usuario.count({ where: { perfil: 'GERENTE_ADM' } })) {
      console.log('Já existe um GERENTE_ADM; seed ignorado.');
      return;
    }

    const email = emailSchema.parse(process.env['SEED_ADMIN_EMAIL']);
    const senha = senhaSchema.parse(process.env['SEED_ADMIN_SENHA']);
    const nome = process.env['SEED_ADMIN_NOME']?.trim() || 'Administrador';

    const criado = await prisma.usuario.create({
      data: { nome, email, perfil: 'GERENTE_ADM', senhaHash: await hashSenha(senha) },
    });
    await prisma.auditoria.create({
      data: { entidade: 'Usuario', entidadeId: String(criado.id), acao: 'SEED' },
    });
    console.log(`GERENTE_ADM criado: ${email}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
