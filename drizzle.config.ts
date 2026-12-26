import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  // Only used to update the online database. The local one updates itself when
  // the server starts, see src/instrumentation.ts.
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
