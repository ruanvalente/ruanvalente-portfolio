// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

import { interpretCodexReview, readCodexReview } from "./codex-review";
import { manualReviewComment } from "./review-contract";

vi.mock("server-only", () => ({}));

const sha = "a".repeat(40);
const old = "b".repeat(40);
const number = 123;
const repo = { full_name: "ruanvalente/ruanvalente-portfolio" };
const codex = { id: 199175422, type: "Bot" };
const owner = { id: 6674232, type: "User" };
const pull = {
  number,
  state: "open",
  draft: false,
  comments: 3,
  user: { id: 368299899, type: "Bot" },
  head: { sha, ref: `editorial/experiences-${"c".repeat(64)}`, repo },
  base: { ref: "main", repo },
};

function summary(
  commit = sha,
  status = "completed",
  pending: boolean | null = false
) {
  const code_review = {
    commit_sha: commit,
    status,
    has_unresolved_findings: pending,
  };
  return {
    user: codex,
    id: 31,
    body: `<!-- codex-pull-request-review-summary -->\n<!-- codex-review-state:v1 ${JSON.stringify({ code_review })} -->`,
  };
}
function request(commit = sha) {
  return { user: owner, id: 32, body: manualReviewComment(commit) };
}

describe("Codex review evidence", () => {
  it.each([
    [summary(sha, "running", null), "running"],
    [summary(sha, "queued", null), "running"],
    [summary(sha, "completed", false), "clean"],
    [summary(sha, "completed", true), "findings"],
    [summary(sha, "completed", null), "unavailable"],
    [summary(sha, "failed", null), "unavailable"],
    [summary("123456", "completed", false), "unavailable"],
  ])(
    "recognizes only a trusted result for the exact commit",
    (comment, state) => {
      expect(interpretCodexReview(sha, [comment])).toEqual({
        headSha: sha,
        state,
        evidence: comment.id,
      });
    }
  );

  it("does not infer a result from a receipt, reaction or an edited comment from a human", () => {
    const fake = { ...summary(), user: owner };
    const reaction = { id: 33, user: codex, body: "👍" };
    const receipt = {
      id: 34,
      user: codex,
      body: "<!-- codex-review-receipt:v1 -->",
    };
    expect(interpretCodexReview(sha, [fake, reaction, receipt])).toEqual({
      headSha: sha,
      state: "waiting",
    });
    const malformed = {
      ...summary(),
      body: summary().body.replace(/"commit_sha":/, ""),
    };
    expect(interpretCodexReview(sha, [malformed]).state).toBe("unavailable");
  });

  it("shows a manual request for the current commit only and never marks it complete", () => {
    expect(interpretCodexReview(sha, [summary(old), request(old)])).toEqual({
      headSha: sha,
      state: "stale",
    });
    expect(interpretCodexReview(sha, [summary(old), request()])).toEqual({
      headSha: sha,
      state: "requested",
      evidence: 32,
    });
    expect(
      interpretCodexReview(sha, [summary(sha, "running"), request()]).state
    ).toBe("running");
  });

  it.each([
    "To use Codex here, connect your account.",
    "You have reached your Codex usage limit.",
  ])(
    "treats a bot connection or quota reply as unavailable, not completed",
    (body) => {
      const problem = { id: 33, user: codex, body };
      expect(interpretCodexReview(sha, [request(), problem])).toEqual({
        headSha: sha,
        state: "unavailable",
        evidence: 33,
      });
      expect(interpretCodexReview(sha, [problem]).state).toBe("unavailable");
    }
  );
});

describe("read the current editorial PR", () => {
  it.each([
    [{ ...pull, draft: true }, "draft"],
    [{ ...pull, state: "closed" }, "closed"],
    [{ ...pull, comments: 101 }, "unavailable"],
  ])(
    "does not read the discussion when it is unnecessary or incomplete",
    async (value, state) => {
      const get = vi.fn();
      await expect(
        readCodexReview({ find: vi.fn().mockResolvedValue(value), get }, number)
      ).resolves.toEqual({ headSha: sha, state });
      expect(get).not.toHaveBeenCalled();
    }
  );

  it("does not read unrelated pull requests, including forks and non-editorial authors", async () => {
    const get = vi.fn();
    for (const value of [
      null,
      { ...pull, user: owner },
      { ...pull, head: { ...pull.head, repo: { full_name: "fork/example" } } },
      { ...pull, head: { ...pull.head, ref: "feature/manual" } },
    ]) {
      await expect(
        readCodexReview({ find: vi.fn().mockResolvedValue(value), get }, number)
      ).resolves.toBeNull();
    }
    expect(get).not.toHaveBeenCalled();
  });

  it("reads a trusted result only if the head stays unchanged during the query", async () => {
    const get = vi.fn().mockResolvedValue([summary()]);
    const find = vi.fn().mockResolvedValue(pull);
    await expect(readCodexReview({ find, get }, number)).resolves.toEqual({
      headSha: sha,
      state: "clean",
      evidence: 31,
    });
    expect(get).toHaveBeenCalledWith("/issues/123/comments?per_page=100");

    find
      .mockResolvedValueOnce(pull)
      .mockResolvedValueOnce({ ...pull, head: { ...pull.head, sha: old } });
    await expect(readCodexReview({ find, get }, number)).resolves.toEqual({
      headSha: old,
      state: "stale",
    });
  });
});
