import { describe, expect, it } from "vitest";

import { getThemeColorMetas, THEME_COLORS } from "@/lib/theme";

describe("getThemeColorMetas", () => {
  it("returns one meta per color scheme for system", () => {
    expect(getThemeColorMetas("system")).toEqual([
      { media: "(prefers-color-scheme: light)", color: THEME_COLORS.light },
      { media: "(prefers-color-scheme: dark)", color: THEME_COLORS.dark },
    ]);
  });

  it("returns the light color for light", () => {
    expect(getThemeColorMetas("light")).toBe("#faf8f5");
  });

  it("returns the dark color for dark", () => {
    expect(getThemeColorMetas("dark")).toBe("#101010");
  });
});
