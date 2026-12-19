import { PrismaClient } from "@/generated/prisma";
import { PrismaClient as PrismaClientWasm } from "@/generated/prisma/wasm";
import { PrismaD1 } from "@prisma/adapter-d1";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export type AppPrismaClient = PrismaClient | PrismaClientWasm;

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Mengembalikan instance PrismaClient yang otomatis menyesuaikan runtime:
 * - Di Cloudflare Workers (production / wrangler preview): menggunakan binding D1 (`env.DB`)
 *   melalui Prisma WASM engine + `@prisma/adapter-d1` per-request.
 * - Di Node.js lokal (`npm run dev`): menggunakan SQLite lokal (`file:./dev.db`).
 */
export async function getPrisma(): Promise<PrismaClient> {
  try {
    const context = await getCloudflareContext({ async: true });
    const d1 = context?.env?.DB;
    if (d1) {
      const adapter = new PrismaD1(d1);
      return new PrismaClientWasm({ adapter }) as unknown as PrismaClient;
    }
  } catch {
    // Berjalan di luar runtime Cloudflare Workers (local Next.js dev server)
  }

  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = new PrismaClient({
      log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    });
  }

  return globalForPrisma.prisma;
}
