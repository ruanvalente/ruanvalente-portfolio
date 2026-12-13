// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

import { loadPublicationDetails } from "./publication-details";

const mocks = vi.hoisted(() => ({
  draftConfig: vi.fn(),
  publisherConfig: vi.fn(),
  withGitHub: vi.fn(),
  history: vi.fn(),
  progress: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/admin/draft/store", () => ({ draftConfig: mocks.draftConfig }));
vi.mock("../github", () => ({
  EDITORIAL_REPO: "ruanvalente/ruanvalente-portfolio",
  publisherConfig: mocks.publisherConfig,
  withEditorialGitHub: mocks.withGitHub,
}));
vi.mock("./history", () => ({ readPublicationRecord: mocks.history }));
vi.mock("./publication-status", () => ({
  readPublicationProgress: mocks.progress,
}));

const history = { number: 71, revision: "saved" };
const progress = { headSha: "a".repeat(40), state: "draft" };
const credentials = { appId: "1", installationId: "2", privateKey: "fixture" };
const gh = {};

beforeEach(() => {
  mocks.draftConfig.mockReset().mockReturnValue({ token: "fixture" });
  mocks.publisherConfig.mockReset().mockReturnValue(credentials);
  mocks.withGitHub.mockReset().mockImplementation((_config, read) => read(gh));
  mocks.history.mockReset().mockResolvedValue(history);
  mocks.progress.mockReset().mockResolvedValue(progress);
});

describe("loadPublicationDetails", () => {
  it.each(["0", "-5", "1.2", "1e5", " ", "9007199254740992"])(
    "does not access providers for an invalid route number (%s)",
    async (number) => {
      await expect(loadPublicationDetails(number)).resolves.toBeNull();
      expect(mocks.draftConfig).not.toHaveBeenCalled();
      expect(mocks.publisherConfig).not.toHaveBeenCalled();
    }
  );

  it("reads history and review-only metadata concurrently", async () => {
    let releaseHistory!: () => void;
    mocks.history.mockImplementationOnce(async () => {
      await new Promise<void>((resolve) => {
        releaseHistory = resolve;
      });
      return history;
    });

    const details = loadPublicationDetails("71");
    expect(mocks.history).toHaveBeenCalledWith("fixture", 71);
    expect(mocks.withGitHub).toHaveBeenCalledWith(
      credentials,
      expect.any(Function),
      "review"
    );
    expect(mocks.progress).toHaveBeenCalledWith(gh, 71);
    releaseHistory();

    await expect(details).resolves.toEqual({
      number: 71,
      record: history,
      status: {
        kind: "confirmed",
        progress,
        pullUrl: "https://github.com/ruanvalente/ruanvalente-portfolio/pull/71",
      },
    });
  });

  it("keeps a confirmed status visible when history fails", async () => {
    mocks.history.mockRejectedValueOnce(new Error("fixture storage error"));
    await expect(loadPublicationDetails("71")).resolves.toMatchObject({
      record: null,
      status: { kind: "confirmed" },
    });
  });

  it("keeps the private record but does not expose a link when GitHub cannot confirm the PR", async () => {
    mocks.withGitHub.mockRejectedValueOnce(new Error("fixture provider error"));
    await expect(loadPublicationDetails("71")).resolves.toEqual({
      number: 71,
      record: history,
      status: { kind: "unavailable" },
    });
  });

  it("distinguishes an unavailable integration from a rejected PR", async () => {
    mocks.draftConfig.mockReturnValueOnce(null);
    mocks.publisherConfig.mockReturnValueOnce(null);
    await expect(loadPublicationDetails("71")).resolves.toEqual({
      number: 71,
      record: null,
      status: { kind: "unavailable" },
    });
    expect(mocks.history).not.toHaveBeenCalled();
    expect(mocks.withGitHub).not.toHaveBeenCalled();

    mocks.progress.mockResolvedValueOnce(null);
    await expect(loadPublicationDetails("71")).resolves.toBeNull();
  });
});
