// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

import { EDITORIAL_REPO } from "../github";
import { readCI, readProduction } from "./signals";

vi.mock("server-only", () => ({}));

const sha = "a".repeat(40);
const previousSha = "b".repeat(40);
const branch = "editorial/experiences-fixture";
const baseRun = {
  id: 1,
  path: ".github/workflows/ci.yml",
  head_sha: sha,
  head_branch: branch,
  event: "pull_request",
  status: "completed",
  conclusion: "success",
  repository: { full_name: EDITORIAL_REPO },
};

const vercel = { id: 35613825, type: "Bot" };
const url =
  "https://ruanvalente-portfolio-fixture-ruan-valentes-projects.vercel.app";
const deployment = {
  id: 2,
  sha,
  environment: "Production",
  original_environment: "Production",
  production_environment: false,
  creator: vercel,
};
const production = {
  id: 3,
  environment: "Production",
  state: "success",
  creator: vercel,
  environment_url: url,
};

describe("publication CI correlation", () => {
  it("ignores another workflow, event, branch, repository, and older head", async () => {
    const get = vi.fn().mockResolvedValue({
      workflow_runs: [
        baseRun,
        { ...baseRun, id: 2, status: "completed", conclusion: "failure" },
        { ...baseRun, id: 3, head_sha: previousSha },
        { ...baseRun, id: 4, path: ".github/workflows/other.yml" },
        { ...baseRun, id: 5, event: "push" },
        { ...baseRun, id: 6, head_branch: "main" },
        { ...baseRun, id: 7, repository: { full_name: "elsewhere/fixture" } },
      ],
    });
    expect(await readCI(sha, branch, "pull_request", get)).toEqual({
      state: "failed",
      href: `https://github.com/${EDITORIAL_REPO}/actions/runs/2`,
    });
    expect(get.mock.calls[0][0]).toContain(`head_sha=${sha}`);
    expect(get.mock.calls[0][0]).toContain("event=pull_request");
  });

  it("does not treat a skipped or missing check as a pass", async () => {
    const get = vi
      .fn()
      .mockResolvedValueOnce({
        workflow_runs: [{ ...baseRun, conclusion: "skipped" }],
      })
      .mockResolvedValueOnce({ workflow_runs: [] });
    expect((await readCI(sha, branch, "pull_request", get)).state).toBe(
      "unknown"
    );
    expect(await readCI(sha, "main", "push", get)).toEqual({
      state: "unknown",
    });
  });
});

describe("production deployment correlation", () => {
  it("requires a Vercel Production success on the exact merge SHA, not a preview", async () => {
    const get = vi
      .fn()
      .mockResolvedValueOnce([
        { ...deployment, id: 8, sha: previousSha },
        { ...deployment, id: 9, environment: "Preview" },
        { ...deployment, id: 10, creator: { id: 1, type: "User" } },
        deployment,
      ])
      .mockResolvedValueOnce([production]);
    expect(await readProduction(sha, get)).toEqual({
      state: "success",
      href: url,
    });
    expect(get.mock.calls[0][0]).toContain(`sha=${sha}`);
    expect(get.mock.calls[1][0]).toContain("/deployments/2/statuses");
  });

  it.each([
    ["failure", url, "failed"],
    ["in_progress", url, "pending"],
    ["inactive", url, "inactive"],
    ["success", "https://unrelated.example", "unknown"],
  ])(
    "handles latest Vercel state %s without assuming success",
    async (state, environment_url, expected) => {
      const get = vi
        .fn()
        .mockResolvedValueOnce([deployment])
        .mockResolvedValueOnce([{ ...production, state, environment_url }]);
      expect((await readProduction(sha, get)).state).toBe(expected);
    }
  );

  it("does not consider a success reported by another actor", async () => {
    const get = vi
      .fn()
      .mockResolvedValueOnce([deployment])
      .mockResolvedValueOnce([
        { ...production, creator: { id: 1, type: "User" } },
      ]);
    expect(await readProduction(sha, get)).toEqual({ state: "unknown" });
  });
});
