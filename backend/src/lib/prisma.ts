import { PrismaClient } from '@prisma/client';

/**
 * Shared PrismaClient instance for repository data access.
 */
export const prisma = new PrismaClient();
