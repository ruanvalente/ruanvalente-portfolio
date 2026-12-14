// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

import { projectCatalogFixture } from "@/test/fixtures/project-catalog";

import {
  parseExperienceContent,
  publishedExperienceDraft,
} from "@/lib/experiences";
import {
  createExperiencePull,
  createProjectPull,
  createResumePull,
  PublicationConflict,
  reviewedContent,
} from "./content-pr";
import { EDITORIAL_REPO, type EditorialGitHub } from "./github";

vi.mock("server-only", () => ({}));

const version = {
  baseSha: "a".repeat(40),
  revision: "c20bbb24-16ce-4d3e-9700-64c083286820",
};
const baseTree = "b".repeat(40);
const nextTree = "c".repeat(40);
const commitSha = "d".repeat(40);
const base = version.baseSha;
const file = '{"schemaVersion":1,"experiences":["fixture"]}\n';

function fakeGitHub() {
  const state = {
    main: base,
    branch: "",
    parent: base,
    tree: nextTree,
    failPull: false,
    losePullResponse: false,
    loseRefResponse: false,
    pullStatus: null as "open" | "closed" | null,
  };

  function pull() {
    return {
      number: 123,
      draft: true,
      state: state.pullStatus,
      head: {
        ref: state.branch,
        sha: commitSha,
        repo: { full_name: EDITORIAL_REPO },
      },
      base: { ref: "main", sha: base },
    };
  }

  const get = vi.fn(async (path: string) => {
    if (path === "/git/ref/heads/main") return { object: { sha: state.main } };
    if (path === `/git/commits/${base}`)
      return { sha: base, tree: { sha: baseTree } };
    if (path === `/git/commits/${commitSha}`)
      return {
        sha: commitSha,
        tree: { sha: state.tree },
        parents: [{ sha: state.parent }],
      };
    if (path.startsWith("/pulls?state=all&head=")) {
      return state.pullStatus ? [pull()] : [];
    }
    throw new Error("Unexpected fixture read");
  });
  const find = vi.fn(async (path: string) =>
    state.branch && path === `/git/ref/heads/${state.branch}`
      ? { object: { sha: commitSha } }
      : null
  );
  const post = vi.fn(async (path: string, data: Record<string, unknown>) => {
    if (path === "/git/blobs") return { sha: "e".repeat(40) };
    if (path === "/git/trees") return { sha: nextTree };
    if (path === "/git/commits") return { sha: commitSha };
    if (path === "/git/refs") {
      if (state.branch) throw new Error("Ref already exists");
      state.branch = String(data.ref).replace("refs/heads/", "");
      if (state.loseRefResponse) throw new Error("Response lost");
      return { object: { sha: commitSha } };
    }
    if (path === "/pulls") {
      if (state.failPull || state.pullStatus) throw new Error("PR not created");
      state.pullStatus = "open";
      if (state.losePullResponse) throw new Error("Response lost");
      return pull();
    }
    throw new Error("Unexpected fixture write");
  });

  return {
    state,
    get,
    post,
    client: { get, find, post } as EditorialGitHub,
    writes: (path: string) => post.mock.calls.filter(([url]) => url === path),
  };
}

describe("reviewed experience projection", () => {
  it("removes hidden entries and draft-only fields and preserves required translations", async () => {
    const content = structuredClone(publishedExperienceDraft());
    content.experiences[0].hidden = true;
    content.experiences[1].technologies = ["Example"];
    content.experiences[1].translations.en.title = "English QA";
    const result = await reviewedContent(content);

    expect(result.status).toBe("ready");
    if (result.status !== "ready") throw new Error("Expected fixture output");
    expect(result.file).toContain('"technologies": ["Example"]');
    expect(result.file).not.toContain('"hidden"');
    expect(parseExperienceContent(JSON.parse(result.file))).toMatchObject(
      content.experiences.slice(1)
    );
  });

  it("refuses a no-op, incomplete translation, or no visible experience", async () => {
    expect(await reviewedContent(publishedExperienceDraft())).toEqual({
      status: "no-changes",
    });
    const content = structuredClone(publishedExperienceDraft());
    content.experiences[0].translations.en.description = " ";
    expect(await reviewedContent(content)).toEqual({ status: "invalid" });
    for (const experience of content.experiences) experience.hidden = true;
    expect(await reviewedContent(content)).toEqual({ status: "invalid" });
  });
});

describe("editorial GitHub writes", () => {
  it.each([
    ["pt-BR", "public/ruanvalente-resume.pdf"],
    ["en", "public/ruanvalente-resume-en.pdf"],
  ] as const)(
    "changes exactly the %s PDF using its fixed path",
    async (locale, path) => {
      const gh = fakeGitHub();
      const base64 = Buffer.from("synthetic document").toString("base64");
      await expect(
        createResumePull(gh.client, version, { locale, base64 }, vi.fn())
      ).resolves.toMatchObject({ status: "opened", draft: true });
      expect(gh.writes("/git/blobs")).toEqual([
        ["/git/blobs", { content: base64, encoding: "base64" }],
      ]);
      expect(gh.writes("/git/trees")).toEqual([
        [
          "/git/trees",
          {
            base_tree: baseTree,
            tree: [{ path, mode: "100644", type: "blob", sha: "e".repeat(40) }],
          },
        ],
      ]);
      expect(gh.state.branch).toMatch(/^editorial\/resumes-[a-f0-9]{64}$/);
    }
  );

  it("creates one content-only commit and a draft PR from the exact reviewed base", async () => {
    const gh = fakeGitHub();
    expect(
      await createExperiencePull(gh.client, version, file, vi.fn())
    ).toEqual({
      status: "opened",
      number: 123,
      headSha: commitSha,
      draft: true,
    });
    expect(gh.state.branch).toMatch(/^editorial\/experiences-[a-f0-9]{64}$/);
    expect(gh.writes("/git/trees")).toEqual([
      [
        "/git/trees",
        {
          base_tree: baseTree,
          tree: [
            {
              path: "content/experiences.json",
              mode: "100644",
              type: "blob",
              content: file,
            },
          ],
        },
      ],
    ]);
    expect(gh.writes("/git/commits")).toEqual([
      [
        "/git/commits",
        expect.objectContaining({ parents: [base], tree: nextTree }),
      ],
    ]);
    expect(gh.writes("/pulls")).toEqual([
      [
        "/pulls",
        expect.objectContaining({
          head: gh.state.branch,
          base: "main",
          draft: true,
        }),
      ],
    ]);
  });

  it("writes only the projects catalog to the exact reviewed draft PR", async () => {
    const gh = fakeGitHub();
    const catalog = projectCatalogFixture();
    const confirmed = vi.fn();
    await expect(
      createProjectPull(gh.client, version, catalog, confirmed)
    ).resolves.toMatchObject({
      status: "opened",
      draft: true,
    });
    expect(confirmed).toHaveBeenCalled();
    expect(gh.state.branch).toMatch(/^editorial\/projects-[a-f0-9]{64}$/);
    expect(gh.writes("/git/trees")).toEqual([
      [
        "/git/trees",
        {
          base_tree: baseTree,
          tree: [
            {
              path: "content/projects.json",
              mode: "100644",
              type: "blob",
              content: expect.any(String),
            },
          ],
        },
      ],
    ]);
    expect(gh.writes("/pulls")).toEqual([
      ["/pulls", expect.objectContaining({ base: "main", draft: true })],
    ]);
  });

  it("recovers the same branch after partial failure and the same PR after a lost response", async () => {
    const gh = fakeGitHub();
    gh.state.loseRefResponse = true;
    gh.state.failPull = true;
    const publish = () =>
      createExperiencePull(gh.client, version, file, vi.fn());
    await expect(publish()).rejects.toThrow();
    expect(gh.state.branch).not.toBe("");
    expect(gh.state.pullStatus).toBeNull();

    gh.state.failPull = false;
    gh.state.losePullResponse = true;
    await expect(publish()).resolves.toEqual({
      status: "opened",
      number: 123,
      headSha: "d".repeat(40),
      draft: true,
    });
    await expect(publish()).resolves.toEqual({
      status: "opened",
      number: 123,
      headSha: "d".repeat(40),
      draft: true,
    });
    expect(gh.writes("/git/commits")).toHaveLength(1);
    expect(gh.writes("/git/refs")).toHaveLength(1);
    expect(gh.writes("/pulls")).toHaveLength(2);

    gh.state.pullStatus = "closed";
    await expect(publish()).resolves.toEqual({
      status: "recorded",
      number: 123,
      headSha: commitSha,
      draft: true,
    });
    expect(gh.writes("/pulls")).toHaveLength(2);
  });

  it("returns the single created PR during simultaneous confirmation", async () => {
    const gh = fakeGitHub();
    const outcomes = await Promise.all([
      createExperiencePull(gh.client, version, file, vi.fn()),
      createExperiencePull(gh.client, version, file, vi.fn()),
    ]);
    expect(outcomes).toEqual([
      { status: "opened", number: 123, headSha: "d".repeat(40), draft: true },
      { status: "opened", number: 123, headSha: "d".repeat(40), draft: true },
    ]);
    expect(gh.state.pullStatus).toBe("open");
  });

  it("rejects stale main before creating any Git object", async () => {
    const gh = fakeGitHub();
    gh.state.main = "f".repeat(40);
    await expect(
      createExperiencePull(gh.client, version, file, vi.fn())
    ).rejects.toMatchObject({
      reason: "base-changed",
    });
    expect(gh.post).not.toHaveBeenCalled();
  });

  it("revalidates the draft after preparing a commit, before exposing the branch", async () => {
    const gh = fakeGitHub();
    const confirm = vi
      .fn()
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new PublicationConflict("revision-changed"));
    await expect(
      createExperiencePull(gh.client, version, file, confirm)
    ).rejects.toMatchObject({
      reason: "revision-changed",
    });
    expect(gh.writes("/git/refs")).toHaveLength(0);
    expect(gh.writes("/pulls")).toHaveLength(0);
  });

  it("never overwrites or publishes an existing branch with a different tree", async () => {
    const gh = fakeGitHub();
    gh.state.failPull = true;
    const publish = () =>
      createExperiencePull(gh.client, version, file, vi.fn());
    await expect(publish()).rejects.toThrow();
    gh.state.tree = "e".repeat(40);
    gh.state.failPull = false;
    await expect(publish()).rejects.toThrow("does not match the review");
    expect(gh.writes("/git/refs")).toHaveLength(1);
    expect(gh.writes("/pulls")).toHaveLength(1);
  });
});
