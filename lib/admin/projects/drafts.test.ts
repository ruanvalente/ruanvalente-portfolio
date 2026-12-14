// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  projectCatalogFixture,
  projectExample,
} from "@/test/fixtures/project-catalog";
import {
  readProjectDraft,
  saveProjectDraft,
  validateProjectChanges,
} from "./drafts";
import { confirmProjectVersion } from "./publication";
import { PROJECT_DRAFT_MAX_BYTES } from "./contract";

const { get, put, readPublished, Conflict } = vi.hoisted(() => ({
  get: vi.fn(),
  put: vi.fn(),
  readPublished: vi.fn(),
  Conflict: class extends Error {},
}));

vi.mock("server-only", () => ({}));
vi.mock("@vercel/blob", () => ({
  get,
  put,
  BlobPreconditionFailedError: Conflict,
}));
vi.mock("@/lib/published-projects", () => ({
  readPublishedProjects: readPublished,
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

function saved(catalog = projectCatalogFixture(), baseSha = store.baseSha) {
  get.mockResolvedValueOnce({
    statusCode: 200,
    blob: { etag: '"qa"' },
    stream: new Response(JSON.stringify({ baseSha, revision, catalog })).body,
  });
}

describe("project draft", () => {
  beforeEach(() => {
    get.mockReset().mockResolvedValue(null);
    put.mockReset().mockResolvedValue(null);
    const published = projectCatalogFixture();
    published.projects[0].technologies = ["react"];
    readPublished.mockReset().mockReturnValue(published);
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

  it("adds newly published projects to a confirmed rebase without replacing existing draft edits", async () => {
    const before = projectCatalogFixture();
    const incoming = structuredClone(before);
    incoming.projects[0].translations["pt-BR"].title =
      "Alteração ainda privada";
    incoming.projects.reverse();
    incoming.featured.reverse();

    const published = readPublished();
    const newProject = projectExample(
      "new-published",
      "Publicado depois do rascunho",
      {
        mock: "ninho",
        technologies: ["react"],
      }
    );
    published.projects.unshift(newProject);
    published.featured.unshift(newProject.id);

    saved(before, "b".repeat(40));
    await expect(
      saveProjectDraft(store, { ...change(), revision, catalog: incoming })
    ).resolves.toBeNull();

    saved(before, "b".repeat(40));
    const result = await saveProjectDraft(store, {
      ...change(),
      revision,
      catalog: incoming,
      rebase: true,
    });
    expect(result?.catalog.projects).toEqual([
      ...incoming.projects,
      newProject,
    ]);
    expect(result?.catalog.featured).toEqual([
      ...incoming.featured,
      newProject.id,
    ]);
    expect(result?.baseSha).toBe(store.baseSha);
    expect(result?.revision).not.toBe(revision);
    expect(put).toHaveBeenCalledWith(
      expect.any(String),
      JSON.stringify(result),
      expect.objectContaining({ ifMatch: '"qa"' })
    );
  });

  it("restores newly published IDs from the publisher, not the rebase payload", async () => {
    const before = projectCatalogFixture();
    const published = readPublished();
    const newProject = projectExample("new-published", "Original publicado", {
      hidden: true,
    });
    published.projects.push(newProject);
    const incoming = structuredClone(before);
    incoming.projects.push(
      projectExample(newProject.id, "Sobrescrita pelo cliente", {
        mock: "ninho",
      })
    );
    incoming.featured.push(newProject.id);

    saved(before, "b".repeat(40));
    const result = await saveProjectDraft(store, {
      ...change(),
      revision,
      catalog: incoming,
      rebase: true,
    });
    expect(result?.catalog.projects.at(-1)).toEqual(newProject);
    expect(result?.catalog.featured).toEqual(before.featured);
  });

  it("does not silently restore an existing published ID an editor tried to remove", async () => {
    const before = projectCatalogFixture();
    const published = readPublished();
    published.projects.push(
      projectExample("new-published", "Original publicado")
    );
    const incoming = structuredClone(before);
    incoming.projects.shift();

    saved(before, "b".repeat(40));
    await expect(
      saveProjectDraft(store, {
        ...change(),
        revision,
        catalog: incoming,
        rebase: true,
      })
    ).rejects.toThrow("identificadores");
    expect(put).not.toHaveBeenCalled();
  });

  it("keeps the prior revision if the combined UTF-8 draft exceeds the storage limit", async () => {
    const translation = {
      title: "€".repeat(120),
      description: "€".repeat(600),
    };
    const project = (index: number) =>
      projectExample(`project-${index}`, "", {
        translations: { en: translation, "pt-BR": translation },
      });
    const before = {
      ...projectCatalogFixture(),
      projects: Array.from({ length: 30 }, (_, index) => project(index)),
      featured: [],
    };
    const published = {
      ...before,
      projects: [
        ...before.projects,
        ...Array.from({ length: 20 }, (_, index) => project(index + 30)),
      ],
    };
    expect(Buffer.byteLength(JSON.stringify(before))).toBeLessThan(
      PROJECT_DRAFT_MAX_BYTES
    );
    readPublished.mockReturnValue(published);
    saved(before, "b".repeat(40));
    await expect(
      saveProjectDraft(store, {
        ...change(),
        catalog: before,
        revision,
        rebase: true,
      })
    ).rejects.toThrow("limite de armazenamento");
    expect(put).not.toHaveBeenCalled();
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
