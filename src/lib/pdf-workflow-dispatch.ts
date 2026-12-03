import { start } from "workflow/api";
import { pdfProcessingWorkflow } from "@/workflows/pdf-processing";

export function isWorkflowEnabled() {
  return process.env.PDF_PROCESSING_MODE === "workflow";
}

export async function dispatchPdfWorkflow(fileId: number): Promise<boolean> {
  console.log("[Workflow] Dispatch requested", {
    fileId,
    mode: process.env.PDF_PROCESSING_MODE,
    enabled: isWorkflowEnabled(),
  });

  if (!isWorkflowEnabled()) {
    console.warn("[Workflow] Workflow processing is disabled");
    return false;
  }

  try {
    console.log(`[Workflow] Starting workflow for file ${fileId}`);
    const run = await start(pdfProcessingWorkflow, [fileId]);
    console.log("[Workflow] Started successfully", {
      fileId,
      runId: run.runId,
    });
    return true;
  } catch (error) {
    console.error("[Workflow] Dispatch failed", { fileId, error });
    return false;
  }
}
