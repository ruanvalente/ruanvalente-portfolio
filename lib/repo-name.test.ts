import { describe, expect, it } from "vitest";

import { repoName } from "@/lib/repo-name";

describe("repoName", () => {
  it("returns the last path segment of a repository URL", () => {
    expect(
      repoName("https://github.com/ruanvalente/ver-o-preco-marketplace")
    ).toBe("ver-o-preco-marketplace");
  });

  it("returns the last path segment of a nested URL", () => {
    expect(repoName("https://github.com/ruanvalente/ninho/tree/main")).toBe(
      "main"
    );
  });

  it("returns the href when the URL has no path segments", () => {
    expect(repoName("https://github.com")).toBe("https://github.com");
  });

  it("returns the href when it is not a valid URL", () => {
    expect(repoName("not-a-url")).toBe("not-a-url");
  });
});
