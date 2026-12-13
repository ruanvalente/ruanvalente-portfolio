// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { EditorialGitHub } from "../github";
import { readPublicationProgress } from "./publication-status";

const mocks = vi.hoisted(() => ({
  editorialPull: vi.fn(),
  codex: vi.fn(),
  ci: vi.fn(),
  deploy: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("../codex-review", () => ({
  editorialPull: mocks.editorialPull,
  readCodexReview: mocks.codex,
}));
vi.mock("./signals", () => ({
  readCI: mocks.ci,
  readProduction: mocks.deploy,
}));

const sha = "a".repeat(40);
const merge = "b".repeat(40);
const changed = "c".repeat(40);
const ref = "editorial/experiences-fixture";
const pull = { number: 11, state: "open", draft: false, head: { sha, ref } };
const editor = {} as EditorialGitHub;

beforeEach(() => {
  mocks.editorialPull.mockReset().mockResolvedValue(pull);
  mocks.codex.mockReset().mockResolvedValue({ state: "running", headSha: sha });
  mocks.ci.mockReset().mockResolvedValue({ state: "success" });
  mocks.deploy.mockReset().mockResolvedValue({ state: "success" });
});

describe("reading publication progress", () => {
  it("queries only head CI until a merge is confirmed", async () => {
    expect(await readPublicationProgress(editor, 11)).toMatchObject({
      state: "open",
      mergeSha: null,
      mainCI: null,
      production: null,
      codex: { state: "running" },
      ci: { state: "success" },
    });
    expect(mocks.ci).toHaveBeenCalledExactlyOnceWith(sha, ref, "pull_request");
    expect(mocks.deploy).not.toHaveBeenCalled();
  });

  it("queries production and main CI for the merge SHA, not the head", async () => {
    mocks.editorialPull.mockResolvedValue({
      ...pull,
      state: "closed",
      merged: true,
      merged_at: "2026-12-13T00:00:00Z",
      merge_commit_sha: merge,
    });
    expect(await readPublicationProgress(editor, 11)).toMatchObject({
      state: "merged",
      headSha: sha,
      mergeSha: merge,
      production: { state: "success" },
    });
    expect(mocks.ci).toHaveBeenCalledWith(merge, "main", "push");
    expect(mocks.deploy).toHaveBeenCalledExactlyOnceWith(merge);
  });

  it("discards old checks and findings if the head changes mid-request", async () => {
    mocks.editorialPull.mockResolvedValueOnce(pull).mockResolvedValueOnce({
      ...pull,
      head: { ...pull.head, sha: changed },
    });
    expect(await readPublicationProgress(editor, 11)).toMatchObject({
      headSha: changed,
      ci: { state: "unknown" },
      codex: { state: "unavailable", headSha: changed },
    });
  });

  it("keeps independent signals visible when one provider has an error", async () => {
    mocks.ci.mockRejectedValueOnce(new Error("rate limit"));
    expect(await readPublicationProgress(editor, 11)).toMatchObject({
      ci: { state: "unknown" },
      codex: { state: "running" },
    });
  });

  it("does not read arbitrary requests", async () => {
    mocks.editorialPull.mockResolvedValue(null);
    expect(await readPublicationProgress(editor, 11)).toBeNull();
    expect(mocks.ci).not.toHaveBeenCalled();
    expect(mocks.codex).not.toHaveBeenCalled();
  });
});
