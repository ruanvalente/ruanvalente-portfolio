import { describe, expect, it } from "vitest";

import source from "@/content/profile.json";

import {
  defaultPortrait,
  parseProfileContent,
  profileFieldLimits,
} from "./profile-content";

describe("profile content contract", () => {
  it("keeps both languages and the original portrait in the published dataset", () => {
    const profile = parseProfileContent(source);
    expect(profile.portrait).toBe(defaultPortrait);
    expect(profile.translations.en.role).toBe("Software Engineer");
    expect(profile.translations["pt-BR"].role).toBe("Engenheiro de Software");
    expect(profile.translations.en.portraitAlt).toBe(
      "Portrait of Ruan Valente"
    );
    expect(profile.translations["pt-BR"].portraitAlt).toBe(
      "Retrato de Ruan Valente"
    );
    expect(Object.keys(profile.translations.en)).toEqual(
      Object.keys(profileFieldLimits)
    );
    expect(Object.keys(profile.translations["pt-BR"])).toEqual(
      Object.keys(profileFieldLimits)
    );
  });

  it("does not substitute one language for an incomplete publication", () => {
    const edited = structuredClone(source);
    edited.translations.en.portraitAlt = "  ";
    expect(parseProfileContent(edited, true).translations.en.portraitAlt).toBe(
      "  "
    );
    expect(() => parseProfileContent(edited)).toThrow("en.portraitAlt");
    expect(() =>
      parseProfileContent({
        ...source,
        translations: { en: source.translations.en },
      })
    ).toThrow("pt-BR");
  });

  it("rejects oversized copy and projects only the allowed fields", () => {
    const tooLong = structuredClone(source);
    tooLong.translations.en.mobileIntroduction = "a".repeat(
      profileFieldLimits.mobileIntroduction + 1
    );
    expect(() => parseProfileContent(tooLong, true)).toThrow(
      "en.mobileIntroduction"
    );
    expect(parseProfileContent({ ...source, adminOnly: "fixture" })).toEqual(
      source
    );
  });

  it.each([
    "https://cdn.example/portrait.webp",
    "/draft/profile.webp",
    "/portfolio-profile-ffffffffffffffffffffffffffffffff.svg",
    "/portfolio-profile-ffffffffffffffffffffffffffffffff.webp?token=abc",
  ])("rejects unsupported public portrait references: %s", (portrait) => {
    expect(() => parseProfileContent({ ...source, portrait })).toThrow(
      "Invalid profile portrait"
    );
  });

  it("accepts a normalized content-addressed portrait path and rejects future schemas", () => {
    const portrait = `/portfolio-profile-${"a".repeat(32)}.webp`;
    expect(parseProfileContent({ ...source, portrait }).portrait).toBe(
      portrait
    );
    expect(() => parseProfileContent({ ...source, schemaVersion: 2 })).toThrow(
      "Invalid profile schema"
    );
  });
});
