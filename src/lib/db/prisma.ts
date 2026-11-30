import { PrismaClient } from "@prisma/client";

// ---------------------------------------------------------------------------
// PrismaClient singleton — prevents multiple instances during hot-reload in
// Next.js development. The global variable survives HMR module invalidation
// whereas a module-level `let` would be re-assigned on every reload.
// ---------------------------------------------------------------------------

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  prismaUnreachableUntil?: number;
};

export const prisma: PrismaClient =
  globalForPrisma.prisma ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["error", "warn"]
        : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

const DB_COOLDOWN_MS = 60_000;

/**
 * Returns true only when DATABASE_URL looks like a real configured Postgres URI
 * (never triggers slow connection attempts when DB is unconfigured or a template).
 */
export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return false;
  if (url.includes("USER:PASSWORD@HOST")) return false;
  // In hosted production (e.g. Render), localhost Postgres is not running unless explicitly local
  if (
    process.env.NODE_ENV === "production" &&
    process.env.RENDER === "true" &&
    /@(?:localhost|127\.0\.0\.1)(?::|\/|$)/i.test(url)
  ) {
    return false;
  }
  return true;
}

/**
 * Runs a Prisma query with a short timeout and circuit-breaker cooldown,
 * immediately falling back to mock data when the database is unconfigured or offline.
 */
export async function withDbFallback<T>(
  queryFn: () => Promise<T>,
  fallbackFn: () => T | Promise<T>,
  timeoutMs = 2000
): Promise<T> {
  if (!isDatabaseConfigured()) {
    return fallbackFn();
  }

  if (
    globalForPrisma.prismaUnreachableUntil &&
    Date.now() < globalForPrisma.prismaUnreachableUntil
  ) {
    return fallbackFn();
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("DB_TIMEOUT")), timeoutMs);
    });
    const result = await Promise.race([queryFn(), timeoutPromise]);
    globalForPrisma.prismaUnreachableUntil = undefined;
    return result;
  } catch {
    globalForPrisma.prismaUnreachableUntil = Date.now() + DB_COOLDOWN_MS;
    return fallbackFn();
  } finally {
    if (timer) clearTimeout(timer);
  }
}
