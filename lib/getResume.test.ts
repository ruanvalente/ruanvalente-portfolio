import { describe, expect, it } from "vitest";

import { getResumePath } from "@/lib/getResume";

describe("getResumePath", () => {
  it("returns the English resume for en", () => {
    expect(getResumePath("en")).toBe("/ruanvalente-resume-en.pdf");
  });

  it("returns the Portuguese resume for pt-BR", () => {
    expect(getResumePath("pt-BR")).toBe("/ruanvalente-resume.pdf");
  });
});
