import "server-only";

import { createRequire } from "node:module";
import { join } from "node:path";
import { Worker } from "node:worker_threads";

import { RESUME_MAX_BYTES, RESUME_TYPE } from "./contract";

export class ResumePdfError extends Error {
  constructor(readonly reason: "size" | "format") {
    super(reason);
  }
}

// Keep parser diagnostics out of application logs: they may quote values from the PDF.
const validateInWorker = (bytes: Uint8Array) =>
  new Promise<boolean>((resolve) => {
    const requireFromApp = createRequire(join(process.cwd(), "package.json"));
    const worker = new Worker(
      `
        const { parentPort, workerData } = require("node:worker_threads");
        const { PDFDocument } = require(workerData.parser);
        PDFDocument.load(workerData.bytes, { throwOnInvalidObject: true, updateMetadata: false })
          .then((pdf) => pdf.getPageCount())
          .then((pages) => parentPort.postMessage(pages >= 1 && pages <= 30))
          .catch(() => parentPort.postMessage(false));
      `,
      {
        eval: true,
        workerData: {
          bytes,
          parser: requireFromApp.resolve("pdf-lib/dist/pdf-lib.min.js"),
        },
        stdout: true,
        stderr: true,
        resourceLimits: { maxOldGenerationSizeMb: 96 },
      }
    );
    worker.stdout.resume();
    worker.stderr.resume();

    const timeout = setTimeout(() => finish(false), 4_000);
    function finish(valid: boolean) {
      clearTimeout(timeout);
      void worker.terminate();
      resolve(valid);
    }
    worker.once("message", (valid: boolean) => finish(valid === true));
    worker.once("error", () => finish(false));
    worker.once("exit", () => finish(false));
  });

export async function validatePdf(bytes: Uint8Array) {
  if (bytes.length > RESUME_MAX_BYTES) throw new ResumePdfError("size");
  const buffer = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (
    !/^%PDF-(?:1\.[0-7]|2\.0)(?:\r\n|[\r\n])/.test(
      buffer.subarray(0, 12).toString("latin1")
    ) ||
    !/%%EOF[\t\r\n ]*$/.test(buffer.subarray(-64).toString("latin1"))
  )
    throw new ResumePdfError("format");

  if (!(await validateInWorker(bytes))) throw new ResumePdfError("format");
}

export async function readPdfRequest(request: Request) {
  if (Number(request.headers.get("content-length")) > RESUME_MAX_BYTES)
    throw new ResumePdfError("size");
  if (request.headers.get("content-type") !== RESUME_TYPE || !request.body)
    throw new ResumePdfError("format");

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > RESUME_MAX_BYTES) {
        await reader.cancel();
        throw new ResumePdfError("size");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = Buffer.concat(chunks, size);
  await validatePdf(bytes);
  return bytes;
}
