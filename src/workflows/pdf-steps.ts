import { randomUUID } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db-config";
import { files } from "@/lib/db-schema";
import {
  claimNextJob,
  failJob,
  getOwnedWorkflowJob,
  JobLeaseLostError,
  PermanentJobError,
  recoverExpiredJobs,
  renewJobLease,
} from "@/lib/pdf-jobs";
import { getCheckpoint } from "@/lib/pdf-checkpoints";
import {
  finalizePdf,
  prepareChunks,
  processEmbeddingBatch,
} from "@/lib/pdf-processor";
import { MAX_FILE_SIZE } from "@/lib/upload-config";
import { WORKER_CONFIG } from "@/lib/worker-config";

export type WorkflowJob = {
  fileId: number;
  workerId: string;
  leaseToken: string;
};

type StepResult =
  | { status: "done" }
  | { status: "more" }
  | { status: "retry" }
  | { status: "failed" }
  | { status: "lost" };

async function loadJob(reference: WorkflowJob) {
  const job = await getOwnedWorkflowJob(
    reference.fileId,
    reference.workerId,
    reference.leaseToken,
  );

  if (!job) {
    return null;
  }

  const renewed = await renewJobLease(
    job,
    WORKER_CONFIG.WORKFLOW_LEASE_DURATION_MS,
  );
  return renewed ? job : null;
}

async function handleFailure(
  reference: WorkflowJob,
  error: unknown,
): Promise<StepResult> {
  const job = await getOwnedWorkflowJob(
    reference.fileId,
    reference.workerId,
    reference.leaseToken,
  );

  if (!job || error instanceof JobLeaseLostError) {
    return { status: "lost" };
  }

  console.error(`[Workflow] File ${reference.fileId} failed`, error);
  const status = await failJob(job, error);
  if (status === "queued") {
    return { status: "retry" };
  }
  return { status };
}

export async function acquirePdfStep(
  fileId: number,
): Promise<WorkflowJob | null> {
  "use step";

  console.log("[Workflow Step] Acquiring document", { fileId });

  const recovered = await recoverExpiredJobs();
  console.log("[Workflow Step] Recovered jobs", { count: recovered.length });

  const job = await claimNextJob(
    `workflow-${randomUUID()}`,
    fileId,
    WORKER_CONFIG.WORKFLOW_LEASE_DURATION_MS,
  );
  if (!job) {
    console.warn("[Workflow Step] No eligible job found", { fileId });
    return null;
  }

  console.log("[Workflow Step] Job acquired", {
    fileId: job.id,
    attempt: job.attemptCount,
    maxAttempts: job.maxAttempts,
  });

  if (job.size > MAX_FILE_SIZE) {
    await failJob(
      job,
      new PermanentJobError("This PDF exceeds the 20 MB processing limit."),
    );
    return null;
  }
  return { fileId: job.id, workerId: job.workerId, leaseToken: job.leaseToken };
}

export async function getPdfStateStep(fileId: number): Promise<string> {
  "use step";

  console.log("[Workflow Step] Starting state lookup", { fileId });
  const [file] = await db
    .select({
      status: files.status,
    })
    .from(files)
    .where(
      and(
        eq(files.id, fileId),
        isNull(files.deletedAt),
        isNull(files.dataPurgedAt),
      ),
    )
    .limit(1);

  const status = file?.status ?? "missing";
  console.log("[Workflow Step] Document state", { fileId, status });
  return status;
}

export async function preparePdfStep(
  reference: WorkflowJob,
): Promise<StepResult> {
  "use step";
  const job = await loadJob(reference);

  if (!job) {
    return { status: "lost" };
  }

  const signal = AbortSignal.timeout(240_000);
  try {
    const checkpoint = await getCheckpoint(job);
    if (!checkpoint.chunksPrepared) {
      await prepareChunks(job, signal);
    }
    return { status: "done" };
  } catch (error) {
    return handleFailure(reference, error);
  }
}

export async function embedPdfStep(
  reference: WorkflowJob,
): Promise<StepResult> {
  "use step";

  const job = await loadJob(reference);

  if (!job) {
    return { status: "lost" };
  }

  const signal = AbortSignal.timeout(240_000);
  try {
    const hasMore = await processEmbeddingBatch(job, signal);
    return { status: hasMore ? "more" : "done" };
  } catch (error) {
    return handleFailure(reference, error);
  }
}

export async function completePdfStep(
  reference: WorkflowJob,
): Promise<StepResult> {
  "use step";
  const job = await loadJob(reference);

  if (!job) {
    const state = await getFileStatus(reference.fileId);
    return { status: state === "completed" ? "done" : "lost" };
  }

  try {
    await finalizePdf(job, AbortSignal.timeout(60_000));
    return { status: "done" };
  } catch (error) {
    return handleFailure(reference, error);
  }
}

async function getFileStatus(fileId: number) {
  const [file] = await db
    .select({ status: files.status })
    .from(files)
    .where(and(eq(files.id, fileId), isNull(files.deletedAt)))
    .limit(1);

  return file?.status;
}
