import { drizzle as drizzlePostgres } from "drizzle-orm/node-postgres";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";

type Database = PgDatabase<PgQueryResultHKT>;

/** Picks the database: Postgres online, PGlite on a laptop. */
function connect(): Database {
  // Online: a real Postgres database, such as Neon.
  if (process.env.DATABASE_URL) {
    return drizzlePostgres(process.env.DATABASE_URL);
  }
  // On a laptop: PGlite, in a folder. `next build` loads this file in several
  // processes at once, but PGlite allows only one connection per folder. The
  // build needs no data, so it uses memory.
  const isBuild = process.env.NEXT_PHASE === "phase-production-build";
  return drizzlePglite(isBuild ? "memory://" : "./.pglite");
}

// Dev mode reloads this file on every edit, so the connection is kept on
// globalThis and reused.
const globalForDb = globalThis as { db?: Database };

export const db = (globalForDb.db ??= connect());
