import { Worker } from "node:worker_threads";

import { resolve } from "node:path";

import { WORKER_CONFIG } from "./worker-config";

type ParserResult = {
  text: string;
  pageCount: number;
};

type ParserResponse =
  | {
      success: true;
      text: string;
      pageCount: number;
    }
  | {
      success: false;
      message: string;
    };

export function extractPdfInWorker(
  filePath: string,
  signal: AbortSignal,
): Promise<ParserResult> {
  signal.throwIfAborted();

  return new Promise((resolveResult, rejectResult) => {
    const workerPath = resolve(
      process.cwd(),
      "workers",
      "pdf-parser.worker.mjs",
    );

    const worker = new Worker(workerPath, {
      workerData: {
        filePath,
      },

      // The parser is plain JavaScript.

      execArgv: [],

      resourceLimits: {
        maxOldGenerationSizeMb: WORKER_CONFIG.PARSER_MAX_OLD_GENERATION_MB,
      },
    });

    let settled = false;

    const finish = async (error?: Error, result?: ParserResult) => {
      if (settled) {
        return;
      }

      settled = true;

      clearTimeout(timeoutId);

      signal.removeEventListener("abort", handleAbort);

      await worker.terminate().catch(() => undefined);

      if (error) {
        rejectResult(error);
      } else if (result) {
        resolveResult(result);
      } else {
        rejectResult(new Error("Parser returned no result."));
      }
    };

    const handleAbort = () => {
      void finish(
        signal.reason instanceof Error
          ? signal.reason
          : new Error("PDF parsing cancelled."),
      );
    };

    const timeoutId = setTimeout(
      () => {
        void finish(new Error("PDF parsing timed out."));
      },

      WORKER_CONFIG.PDF_PARSE_TIMEOUT_MS,
    );

    worker.on("message", (message: ParserResponse) => {
      if (!message.success) {
        void finish(new Error(message.message));

        return;
      }

      void finish(undefined, {
        text: message.text,

        pageCount: message.pageCount,
      });
    });

    worker.on("error", (error) => {
      void finish(error);
    });

    worker.on("exit", (code) => {
      if (!settled) {
        void finish(
          new Error(`PDF parser exited unexpectedly with code ${code}.`),
        );
      }
    });

    signal.addEventListener("abort", handleAbort, { once: true });

    if (signal.aborted) {
      handleAbort();
    }
  });
}
