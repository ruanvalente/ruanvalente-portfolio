// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  listPublicationRecords,
  readPublicationRecord,
  rememberPublication,
} from "./history";

vi.mock("server-only", () => ({}));
const blob = vi.hoisted(() => ({ put: vi.fn(), get: vi.fn(), list: vi.fn() }));
vi.mock("@vercel/blob", () => blob);

const version = {
  revision: "c20bbb24-16ce-4d3e-9700-64c083286820",
  baseSha: "a".repeat(40),
};
const head = "b".repeat(40);
const path = "portfolio-admin/v1/publications/11.json";
const record = {
  ...version,
  schema: 1,
  number: 11,
  author: "6674232",
  openedHeadSha: head,
  recordedAt: "2026-12-13T00:00:00Z",
};

function fromStorage(value: unknown) {
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode(JSON.stringify(value)));
      controller.close();
    },
  });
  return { statusCode: 200, stream };
}

beforeEach(() => {
  blob.put.mockReset().mockResolvedValue({});
  blob.get.mockReset().mockResolvedValue(null);
  blob.list.mockReset().mockResolvedValue({ blobs: [], hasMore: false });
});

describe("private publication history", () => {
  it("records metadata without content or credentials and never overwrites", async () => {
    await rememberPublication("test-token", version, {
      number: 11,
      headSha: head,
    });
    expect(blob.put).toHaveBeenCalledOnce();
    const [key, body, options] = blob.put.mock.calls[0];
    expect(key).toBe(path);
    expect(JSON.parse(body)).toEqual({
      ...record,
      recordedAt: expect.any(String),
    });
    expect(options).toMatchObject({
      access: "private",
      allowOverwrite: false,
      addRandomSuffix: false,
    });
    expect(body).not.toContain("test-token");
  });

  it.each([
    [null],
    [[]],
    [{ ...record, schema: 2 }],
    [{ ...record, number: 12 }],
    [{ ...record, author: "6674233" }],
    [{ ...record, revision: 42 }],
    [{ ...record, revision: "invalid" }],
    [{ ...record, baseSha: "other" }],
    [{ ...record, openedHeadSha: "c".repeat(39) }],
    [{ ...record, recordedAt: 12 }],
    [{ ...record, recordedAt: "not-a-date" }],
  ])("rejects corrupted or unbound persisted records", async (value) => {
    blob.get.mockResolvedValueOnce(fromStorage(value));
    await expect(readPublicationRecord("test-token", 11)).rejects.toThrow(
      "Invalid publication record"
    );
  });

  it("returns only approved metadata even with extra stored fields", async () => {
    blob.get.mockResolvedValueOnce(
      fromStorage({ ...record, content: "not part of the record" })
    );
    await expect(readPublicationRecord("test-token", 11)).resolves.toEqual(
      record
    );
  });

  it("retries idempotently only with the same record", async () => {
    blob.put.mockRejectedValue(new Error("record exists"));
    blob.get
      .mockResolvedValueOnce(fromStorage(record))
      .mockResolvedValueOnce(
        fromStorage({ ...record, openedHeadSha: "c".repeat(40) })
      );
    await expect(
      rememberPublication("test-token", version, { number: 11, headSha: head })
    ).resolves.toBeUndefined();
    await expect(
      rememberPublication("test-token", version, { number: 11, headSha: head })
    ).rejects.toThrow("Publication was not recorded");
  });

  it("reads only valid records from the private prefix, with bounded pagination", async () => {
    blob.list.mockResolvedValueOnce({
      blobs: [{ pathname: path }, { pathname: "unrelated/11.json" }],
      hasMore: true,
      cursor: "next",
    });
    blob.get.mockResolvedValueOnce(fromStorage(record));
    expect(await listPublicationRecords("test-token", "first")).toEqual({
      records: [record],
      next: "next",
    });
    expect(blob.list).toHaveBeenCalledWith(
      expect.objectContaining({
        cursor: "first",
        limit: 20,
        prefix: "portfolio-admin/v1/publications/",
      })
    );
    expect(blob.get).toHaveBeenCalledExactlyOnceWith(
      path,
      expect.objectContaining({ access: "private", useCache: false })
    );
    await expect(readPublicationRecord("test-token", -1)).resolves.toBeNull();
  });
});
