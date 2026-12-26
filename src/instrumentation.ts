import type { PgliteDatabase } from "drizzle-orm/pglite";

// Next.js calls this once when the server starts, before the first page.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  // Online, the tables are updated once per deploy instead. See vercel.json.
  if (process.env.DATABASE_URL) return;

  // Bring the tables up to date here, over the server's own connection, because
  // PGlite does not allow a second program to open the database meanwhile.
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const { db } = await import("./db/client");
  await migrate(db as PgliteDatabase, { migrationsFolder: "./drizzle" });
}
