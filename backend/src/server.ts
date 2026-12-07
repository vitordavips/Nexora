import { criarApp } from './app';
import { env } from './core/config';
import { criarPrisma } from './core/db';

const prisma = criarPrisma();
const app = criarApp(prisma);

const servidor = app.listen(env.PORT, () => {
  console.log(`API Nexora ouvindo na porta ${env.PORT} (${env.NODE_ENV})`);
});

async function encerrar(sinal: string): Promise<void> {
  console.log(`${sinal} recebido, encerrando...`);
  servidor.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
  // Garante a saída se alguma conexão ficar pendurada.
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGTERM', () => void encerrar('SIGTERM'));
process.on('SIGINT', () => void encerrar('SIGINT'));
