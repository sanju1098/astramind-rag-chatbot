import { parentPort, workerData } from "node:worker_threads";

import PDFParser from "pdf2json";

if (!parentPort) {
  throw new Error("PDF parser must run inside a worker thread.");
}

function decodeText(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function sanitizeText(text) {
  return text
    .replace(
      /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g,
      "",
    )
    .replace(/\uFFFD/g, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
}

function extractPdf(filePath) {
  return new Promise((resolve, reject) => {
    const parser = new PDFParser();

    parser.once("pdfParser_dataError", (error) => {
      reject(new Error(String(error?.parserError ?? "PDF parsing failed.")));
    });

    parser.once("pdfParser_dataReady", (data) => {
      try {
        const pages = data.Pages ?? [];

        const pageTexts = [];

        for (const page of pages) {
          const text = (page.Texts ?? [])
            .map((item) =>
              (item.R ?? []).map((run) => decodeText(run.T ?? "")).join(""),
            )
            .join(" ");

          pageTexts.push(text);
        }

        resolve({
          text: sanitizeText(pageTexts.join("\n\n")),

          pageCount: pages.length,
        });
      } catch (error) {
        reject(error);
      }
    });

    Promise.resolve()
      .then(() => parser.loadPDF(filePath))
      .catch(reject);
  });
}

async function main() {
  try {
    const result = await extractPdf(workerData.filePath);

    parentPort.postMessage({
      success: true,

      text: result.text,

      pageCount: result.pageCount,
    });
  } catch (error) {
    parentPort.postMessage({
      success: false,

      message:
        error instanceof Error ? error.message : "PDF extraction failed.",
    });
  }
}

await main();
