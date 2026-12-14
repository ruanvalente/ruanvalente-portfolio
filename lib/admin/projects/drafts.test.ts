// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

import { projectCatalogFixture } from "@/test/fixtures/project-catalog";
import {
  readProjectDraft,
  saveProjectDraft,
  validateProjectChanges,
} from "./drafts";
import { confirmProjectVersion } from "./publication";

const { get, put, Conflict } = vi.hoisted(() => ({
  get: vi.fn(),
  put: vi.fn(),
  Conflict: class extends Error {},
}));

vi.mock("server-only", () => ({}));
vi.mock("@vercel/blob", () => ({
  get,
  put,
  BlobPreconditionFailedError: Conflict,
}));
vi.mock("@/lib/published-projects", async () => ({
  readPublishedProjects() {
    const published = projectCatalogFixture();
    published.projects[0].technologies = ["react"];
    return published;
  },
}));
vi.mock("@/lib/published-technologies", () => ({
  readPublishedTechnologies: () => ({
    items: [
      { id: "react", archived: true },
      { id: "typescript", archived: false },
    ],
  }),
}));

const store = { token: "qa-local", baseSha: "a".repeat(40) };
const revision = "35e5844d-5552-49d5-b8ea-0080e4c5ff9b";
const change = () => ({
  baseSha: store.baseSha,
  revision: null,
  catalog: projectCatalogFixture(),
  rebase: false,
});

function saved(catalog = projectCatalogFixture()) {
  get.mockResolvedValueOnce({
    statusCode: 200,
    blob: { etag: '"qa"' },
    stream: new Response(
      JSON.stringify({ baseSha: store.baseSha, revision, catalog })
    ).body,
  });
}

describe("project draft", () => {
  beforeEach(() => {
    get.mockReset().mockResolvedValue(null);
    put.mockReset().mockResolvedValue(null);
  });

  it("reads the baseline and creates the first revision in private storage", async () => {
    expect(await readProjectDraft(store)).toMatchObject({
      revision: null,
      baseSha: store.baseSha,
    });
    const result = await saveProjectDraft(store, change());
    expect(result?.revision).toBeTruthy();
    expect(put).toHaveBeenCalledWith(
      "portfolio-admin/v1/drafts/projects.json",
      expect.any(String),
      expect.objectContaining({
        access: "private",
        addRandomSuffix: false,
        allowOverwrite: false,
      })
    );
  });

  it("matches both revision and ETag, rejecting unchanged stale tabs", async () => {
    saved();
    expect(await saveProjectDraft(store, change())).toBeNull();
    expect(put).not.toHaveBeenCalled();
    saved();
    put.mockRejectedValueOnce(new Conflict());
    expect(await saveProjectDraft(store, { ...change(), revision })).toBeNull();
    expect(put).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(String),
      expect.objectContaining({
        allowOverwrite: true,
        ifMatch: '"qa"',
      })
    );
  });

  it("protects stable IDs and permits archived technology only in published uses", () => {
    const catalog = projectCatalogFixture();
    catalog.projects[0].technologies = ["react"];
    expect(() => validateProjectChanges(catalog)).not.toThrow();
    catalog.projects[1].technologies.push("react");
    expect(() => validateProjectChanges(catalog)).toThrow("usos existentes");
    catalog.projects.shift();
    expect(() => validateProjectChanges(catalog)).toThrow("identificadores");
  });

  it("cannot confirm a different base, stale revision or incomplete published text", async () => {
    const complete = projectCatalogFixture();
    await expect(
      confirmProjectVersion(store, { baseSha: "b".repeat(40), revision })
    ).rejects.toMatchObject({ reason: "base-changed" });
    saved(complete);
    await expect(
      confirmProjectVersion(store, {
        baseSha: store.baseSha,
        revision: crypto.randomUUID(),
      })
    ).rejects.toMatchObject({ reason: "revision-changed" });
    complete.projects[0].translations.en.title = "";
    saved(complete);
    await expect(
      confirmProjectVersion(store, { baseSha: store.baseSha, revision })
    ).rejects.toThrow("Complete os dois idiomas");
  });
});
