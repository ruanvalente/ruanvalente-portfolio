import { describe, expect, it } from "vitest";

import published from "@/content/profile.json";
import { profileFixture } from "@/test/fixtures/profile-copy";

import {
  defaultPortrait,
  parseProfileContent,
  profileFieldLimits,
} from "./profile-content";

describe("profile content contract", () => {
  it("validates the current published dataset without fixing its editorial values", () => {
    const profile = parseProfileContent(published);
    expect(profile).toEqual(published);
    expect(Object.keys(profile.translations.en)).toEqual(
      Object.keys(profileFieldLimits)
    );
    expect(Object.keys(profile.translations["pt-BR"])).toEqual(
      Object.keys(profileFieldLimits)
    );
  });

  it("keeps the two languages separate when parsing an independent fixture", () => {
    const profile = parseProfileContent(profileFixture);
    expect(profile.portrait).toBe(defaultPortrait);
    expect(profile.translations.en.role).toBe("QA Software Specialist");
    expect(profile.translations["pt-BR"].role).toBe("Especialista de QA");
    expect(profile.translations.en.portraitAlt).toBe(
      "Synthetic portrait for QA"
    );
    expect(profile.translations["pt-BR"].portraitAlt).toBe(
      "Retrato sintético para QA"
    );
  });

  it("does not substitute one language for an incomplete publication", () => {
    const edited = structuredClone(profileFixture);
    edited.translations.en.portraitAlt = "  ";
    expect(parseProfileContent(edited, true).translations.en.portraitAlt).toBe(
      "  "
    );
    expect(() => parseProfileContent(edited)).toThrow("en.portraitAlt");
    expect(() =>
      parseProfileContent({
        ...profileFixture,
        translations: { en: profileFixture.translations.en },
      })
    ).toThrow("pt-BR");
  });

  it("rejects oversized copy and projects only the allowed fields", () => {
    const tooLong = structuredClone(profileFixture);
    tooLong.translations.en.mobileIntroduction = "a".repeat(
      profileFieldLimits.mobileIntroduction + 1
    );
    expect(() => parseProfileContent(tooLong, true)).toThrow(
      "en.mobileIntroduction"
    );
    expect(
      parseProfileContent({ ...profileFixture, adminOnly: "fixture" })
    ).toEqual(profileFixture);
  });

  it.each([
    "https://cdn.example/portrait.webp",
    "/draft/profile.webp",
    "/portfolio-profile-ffffffffffffffffffffffffffffffff.svg",
    "/portfolio-profile-ffffffffffffffffffffffffffffffff.webp?token=abc",
  ])("rejects unsupported public portrait references: %s", (portrait) => {
    expect(() => parseProfileContent({ ...profileFixture, portrait })).toThrow(
      "Invalid profile portrait"
    );
  });

  it("accepts a normalized content-addressed portrait path and rejects future schemas", () => {
    const portrait = `/portfolio-profile-${"a".repeat(32)}.webp`;
    expect(parseProfileContent({ ...profileFixture, portrait }).portrait).toBe(
      portrait
    );
    expect(() =>
      parseProfileContent({ ...profileFixture, schemaVersion: 2 })
    ).toThrow("Invalid profile schema");
  });
});
