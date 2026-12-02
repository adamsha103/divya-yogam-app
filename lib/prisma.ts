import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined };

function getNormalizedDatabaseUrl(): string | undefined {
  const rawUrl = (process.env.DATABASE_URL || process.env.DATABASE_URI || process.env.POSTGRES_URL)?.trim();
  if (!rawUrl) return undefined;

  try {
    const url = new URL(rawUrl);
    // Ensure sslmode=require for Neon PostgreSQL
    if (!url.searchParams.has('sslmode')) {
      url.searchParams.set('sslmode', 'require');
    }
    // Remove all extra query params so Prisma uses clean standard SSL connection
    url.searchParams.delete('connect_timeout');
    url.searchParams.delete('pool_timeout');
    url.searchParams.delete('pgbouncer');
    url.searchParams.delete('connection_limit');
    const finalUrl = url.toString();
    // Ensure process.env.DATABASE_URL is also set so Prisma schema engine has access
    process.env.DATABASE_URL = finalUrl;
    return finalUrl;
  } catch {
    process.env.DATABASE_URL = rawUrl;
    return rawUrl;
  }
}

function createPrismaClient(): PrismaClient {
  const url = getNormalizedDatabaseUrl();

  return new PrismaClient({
    datasources: url
      ? {
          db: {
            url,
          },
        }
      : undefined,
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

globalForPrisma.prisma = prisma;

/**
 * Executes a database operation with automatic retry on transient connection drops
 * (e.g. "Connection terminated unexpectedly", socket drops, Neon cold-start wakeups, pool timeouts).
 */
export async function withDbRetry<T>(operation: () => Promise<T>, maxRetries = 3): Promise<T> {
  let lastError: any;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (err: any) {
      lastError = err;
      const msg = String(err?.message || '');
      const isConnectionIssue =
        msg.includes('Connection terminated') ||
        msg.includes("Can't reach database server") ||
        msg.includes('connection closed') ||
        msg.includes('ECONNRESET') ||
        msg.includes('ETIMEDOUT') ||
        msg.includes('Timed out fetching a new connection') ||
        msg.includes('connection pool') ||
        err?.code === 'P1001' ||
        err?.code === 'P1002' ||
        err?.code === 'P1008' ||
        err?.code === 'P1017' ||
        err?.code === 'P2024';

      if (isConnectionIssue && attempt < maxRetries) {
        const delay = attempt * 1000;
        console.warn(`[Prisma] Connection issue detected on attempt ${attempt} (${err?.code || 'timeout'}). Retrying in ${delay}ms...`);
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}
