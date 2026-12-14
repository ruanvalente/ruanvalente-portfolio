// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

import { technologyCatalogFixture } from "@/test/fixtures/technology-catalog";
import { TechnologyCatalogError } from "@/lib/technology-catalog";
import {
  parseTechnologyWrite,
  readTechnologyDraft,
  saveTechnologyDraft,
  validateTechnologyChange,
} from "./drafts";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/published-technologies", async () => ({
  readPublishedTechnologies: (
    await import("@/test/fixtures/technology-catalog")
  ).technologyCatalogFixture,
}));

const { get, put, PreconditionError } = vi.hoisted(() => ({
  get: vi.fn(),
  put: vi.fn(),
  PreconditionError: class extends Error {},
}));
vi.mock("@vercel/blob", () => ({
  get,
  put,
  BlobPreconditionFailedError: PreconditionError,
}));

const config = { token: "local-fixture", baseSha: "a".repeat(40) };
const catalog = () => technologyCatalogFixture();
const uuid = "35e5844d-5552-49d5-b8ea-0080e4c5ff9b";
const input = () => ({
  ...config,
  catalog: catalog(),
  revision: null,
  rebase: false,
});
function saved(baseSha = config.baseSha) {
  const body = { catalog: catalog(), baseSha, revision: uuid };
  const stream = new Response(JSON.stringify(body)).body;
  get.mockResolvedValueOnce({
    statusCode: 200,
    blob: { etag: '"fixture"' },
    stream,
  });
  return body;
}

describe("technology drafts", () => {
  beforeEach(() => {
    get.mockReset().mockResolvedValue(null);
    put.mockReset().mockResolvedValue({});
  });

  it("creates a private draft without overwriting a concurrent first write", async () => {
    const snapshot = await saveTechnologyDraft(config, input());
    expect(snapshot?.revision).toBeTruthy();
    expect(put).toHaveBeenCalledWith(
      "portfolio-admin/v1/drafts/technologies.json",
      expect.any(String),
      expect.objectContaining({
        access: "private",
        addRandomSuffix: false,
        allowOverwrite: false,
      })
    );
    expect(await readTechnologyDraft(config)).toEqual({
      baseSha: config.baseSha,
      revision: null,
      catalog: catalog(),
    });
  });

  it("uses the Blob ETag after matching the saved revision", async () => {
    saved();
    const change = { ...input(), revision: uuid };
    expect(await saveTechnologyDraft(config, change)).not.toBeNull();
    expect(put).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(String),
      expect.objectContaining({ allowOverwrite: true, ifMatch: '"fixture"' })
    );
  });

  it("rejects stale tabs and concurrent writes", async () => {
    saved();
    expect(await saveTechnologyDraft(config, input())).toBeNull();
    expect(put).not.toHaveBeenCalled();
    saved();
    put.mockRejectedValueOnce(new PreconditionError());
    expect(
      await saveTechnologyDraft(config, { ...input(), revision: uuid })
    ).toBeNull();
  });

  it("requires explicit rebase and validates identities before storing anything", async () => {
    saved("b".repeat(40));
    expect(
      await saveTechnologyDraft(config, { ...input(), revision: uuid })
    ).toBeNull();
    saved("b".repeat(40));
    expect(
      await saveTechnologyDraft(config, {
        ...input(),
        revision: uuid,
        rebase: true,
      })
    ).not.toBeNull();
    const next = catalog();
    next.items[0].alias = "new-alias";
    expect(() => validateTechnologyChange(next, catalog())).toThrow(
      TechnologyCatalogError
    );
    next.items.shift();
    expect(() => validateTechnologyChange(next, catalog())).toThrow(
      /sem remover/
    );
  });

  it("cannot add an archived technology to a category that did not use it", () => {
    const previous = catalog();
    const next = catalog();
    next.items.find(({ id }) => id === "react")!.archived = true;
    expect(() => validateTechnologyChange(next, previous)).not.toThrow();
    next.categories[0].items.push("react");
    expect(() => validateTechnologyChange(next, previous)).toThrow(
      /usos existentes/
    );
  });

  it("rejects invalid input and normalizes a valid write", () => {
    expect(() => parseTechnologyWrite(null)).toThrow(TechnologyCatalogError);
    expect(parseTechnologyWrite(input())).toMatchObject({
      revision: null,
      rebase: false,
    });
  });
});
