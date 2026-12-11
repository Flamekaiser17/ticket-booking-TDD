import { PrismaClient, type Prisma } from '@prisma/client';

/**
 * Shared PrismaClient instance for repository data access.
 */
export const prisma = new PrismaClient();

const DEFAULT_TX_OPTIONS = {
  maxWait: 10000,
  timeout: 15000,
};

/**
 * Executes a callback inside a Prisma interactive transaction with cloud-friendly timeouts.
 */
export async function runInTransaction<T>(
  work: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  return prisma.$transaction(work, DEFAULT_TX_OPTIONS);
}
