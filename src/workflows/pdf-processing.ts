import { sleep } from "workflow";
import {
  acquirePdfStep,
  completePdfStep,
  embedPdfStep,
  getPdfStateStep,
  preparePdfStep,
} from "./pdf-steps";

export async function pdfProcessingWorkflow(fileId: number) {
  "use workflow";

  for (let attempt = 0; attempt < 10; attempt++) {
    const state = await getPdfStateStep(fileId);
    if (
      state === "completed" ||
      state === "failed" ||
      state === "missing" ||
      state === "uploading"
    ) {
      return {
        fileId,
        status: state,
      };
    }

    const job = await acquirePdfStep(fileId);
    if (!job) {
      await sleep("2m");
      continue;
    }

    const prepared = await preparePdfStep(job);
    if (prepared.status === "failed") {
      return { fileId, status: "failed" };
    }

    if (prepared.status !== "done") {
      await sleep("5m");
      continue;
    }

    let retryRequired = false;

    while (true) {
      const result = await embedPdfStep(job);
      if (result.status === "done") {
        break;
      }

      if (result.status === "failed") {
        return {
          fileId,
          status: "failed",
        };
      }

      if (result.status !== "more") {
        retryRequired = true;
        break;
      }

      await sleep("61s");
    }

    if (retryRequired) {
      await sleep("5m");
      continue;
    }

    const completed = await completePdfStep(job);

    if (completed.status === "done") {
      return { fileId, status: "completed" };
    }

    if (completed.status === "failed") {
      return { fileId, status: "failed" };
    }

    await sleep("5m");
  }
  return { fileId, status: "recovery-required" };
}
