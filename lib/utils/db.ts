import { PrismaClient } from '@/lib/generated/prisma/client';
import type { Prisma } from '@/lib/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const logLevel: Prisma.LogLevel[] =
  process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'];

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
    log: logLevel,
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

