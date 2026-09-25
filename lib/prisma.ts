import { PrismaPg } from "@prisma/adapter-pg";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { PrismaClient } from "./generated/prisma/client";
import { normalizeDatabaseUrl } from "./database-url";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };
type CelestiaCloudflareEnv = CloudflareEnv & {
  HYPERDRIVE?: { connectionString: string };
};

const getConnectionString = () => {
  try {
    const env = getCloudflareContext().env as CelestiaCloudflareEnv;
    const connectionString = env.HYPERDRIVE?.connectionString;
    if (connectionString) return connectionString;
  } catch {
    // Local Next.js and build-time execution use the project env files.
  }

  return normalizeDatabaseUrl(process.env.DATABASE_URL);
};

const createPrisma = (): PrismaClient => {
  const connectionString = getConnectionString();
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set. Add your Supabase Postgres connection string to .env.local.",
    );
  }

  const adapter = new PrismaPg({
    connectionString,
    ssl: { rejectUnauthorized: false },
    max: 10,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 5000,
  });

  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
};

export const prisma = globalForPrisma.prisma ?? createPrisma();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
