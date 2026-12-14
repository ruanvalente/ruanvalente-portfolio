// @vitest-environment node
import { PDFDocument } from "pdf-lib";
import { describe, expect, it, vi } from "vitest";

import { RESUME_MAX_BYTES, RESUME_TYPE } from "./contract";
import { readPdfRequest, validatePdf } from "./pdf";

vi.mock("server-only", () => ({}));

async function samplePdf() {
  const pdf = await PDFDocument.create();
  pdf.addPage().drawText("Synthetic test fixture");
  return new Uint8Array(await pdf.save());
}

function incoming(body: BodyInit, headers: Record<string, string> = {}) {
  return new Request("https://example.test", {
    method: "PUT",
    body,
    headers: { "Content-Type": RESUME_TYPE, ...headers },
  });
}

describe("resume PDF validation", () => {
  it("accepts a generated PDF and preserves its bytes", async () => {
    const bytes = await samplePdf();
    expect(await readPdfRequest(incoming(bytes))).toEqual(Buffer.from(bytes));
  });

  it("rejects false MIME and PDF envelopes without a document", async () => {
    await expect(
      readPdfRequest(
        incoming(await samplePdf(), { "Content-Type": "text/html" })
      )
    ).rejects.toMatchObject({ reason: "format" });
    await expect(
      validatePdf(Buffer.from("%PDF-1.7\nnot a document\n%%EOF"))
    ).rejects.toMatchObject({ reason: "format" });
    await expect(
      validatePdf(Buffer.from("<html>fake pdf</html>"))
    ).rejects.toMatchObject({ reason: "format" });
  });

  it("enforces the size limit with and without a content-length header", async () => {
    await expect(
      readPdfRequest(
        incoming("", { "Content-Length": String(RESUME_MAX_BYTES + 1) })
      )
    ).rejects.toMatchObject({ reason: "size" });
    await expect(
      readPdfRequest(incoming(new Uint8Array(RESUME_MAX_BYTES + 1)))
    ).rejects.toMatchObject({ reason: "size" });
  });

  it("rejects more than thirty pages", async () => {
    const pdf = await PDFDocument.create();
    for (let page = 0; page < 31; page++) pdf.addPage();
    await expect(validatePdf(await pdf.save())).rejects.toMatchObject({
      reason: "format",
    });
  });
});
