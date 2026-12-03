import { timingSafeEqual } from "node:crypto";
import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db-config";
import { files } from "@/lib/db-schema";
import { runDatabaseMaintenance } from "@/lib/db-maintenance";
import { recoverExpiredJobs } from "@/lib/pdf-jobs";
import {
  dispatchPdfWorkflow,
  isWorkflowEnabled,
} from "@/lib/pdf-workflow-dispatch";

export const runtime = "nodejs";
export const maxDuration = 300;
export const dynamic = "force-dynamic";

function isAuthorized(request: Request) {
  const secret = process.env.CRON_SECRET;

  if (!secret) {
    return false;
  }

  const received = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return (
    received.length === expected.length && timingSafeEqual(received, expected)
  );
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return Response.json({ success: false }, { status: 401 });
  }

  try {
    const recovered = await recoverExpiredJobs();

    let dispatched = 0;
    let dispatchFailed = 0;

    if (isWorkflowEnabled()) {
      const queued = await db
        .select({
          id: files.id,
        })
        .from(files)
        .where(
          and(
            eq(files.status, "queued"),
            isNull(files.deletedAt),
            isNull(files.dataPurgedAt),
            sql`
              ${files.attemptCount}
              < ${files.maxAttempts}
            `,
            sql`
              (
                ${files.nextRetryAt} IS NULL
                OR ${files.nextRetryAt} <= NOW()
              )
            `,
          ),
        )
        .orderBy(files.createdAt, files.id)
        .limit(10);

      for (const file of queued) {
        const started = await dispatchPdfWorkflow(file.id);

        if (started) {
          dispatched++;
        } else {
          dispatchFailed++;
        }
      }
    }

    const maintenance = await runDatabaseMaintenance();
    return Response.json(
      {
        success: maintenance.failedTasks === 0 && dispatchFailed === 0,
        recovered: recovered.length,
        dispatched,
        dispatchFailed,
        maintenance,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("[Maintenance API]", error);

    return Response.json(
      { success: false, message: "Maintenance execution failed." },
      { status: 500 },
    );
  }
}
