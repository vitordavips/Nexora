import { PrismaClient } from '@prisma/client';

export function criarPrisma(): PrismaClient {
  return new PrismaClient();
}

export type { PrismaClient };
