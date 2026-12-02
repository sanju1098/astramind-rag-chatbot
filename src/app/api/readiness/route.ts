import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db-config";
import { createLogger, getErrorMetadata } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 10;

const logger = createLogger("readiness");

export async function GET() {
  try {
    await db.execute(sql`SELECT 1`);
    return NextResponse.json(
      {
        service: "astramind",
        status: "ready",
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      },
    );
  } catch (error) {
    logger.error("Database readiness check failed", getErrorMetadata(error));

    return NextResponse.json(
      {
        service: "astramind",
        status: "unavailable",
      },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }
}
