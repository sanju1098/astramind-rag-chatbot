import { neon } from "@neondatabase/serverless";
import { config } from "dotenv";
import { drizzle } from "drizzle-orm/neon-http";

config({ path: ".env.local" });

const databaseUrl = process.env.NEON_DATABASE_URL?.trim();
if (!databaseUrl) {
  throw new Error("Missing required environment variable: NEON_DATABASE_URL");
}

const sql = neon(databaseUrl);
export const db = drizzle(sql);
