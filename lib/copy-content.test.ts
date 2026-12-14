import { describe, expect, it } from "vitest";

import raw from "@/content/copy.json";
import { createTranslator } from "./i18n";
import {
  copyKeys,
  copyTextLimit,
  parseCopyContent,
  principleIds,
} from "./copy-content";

describe("portfolio copy", () => {
  it("keeps both public translations in the same versioned document", () => {
    const parsed = parseCopyContent(raw);
    for (const lang of ["en", "pt-BR"] as const) {
      const t = createTranslator(lang);
      for (const key of copyKeys)
        expect(t(key)).toBe(parsed.strings[lang][key]);
    }
    expect(new Set(parsed.principles)).toEqual(new Set(principleIds));
  });

  it.each([
    { key: "email", value: "qa@exam ple.com" },
    { key: "email", value: "qa@example.com?subject=foo" },
    { key: "linkedin", value: "https://linkedin.com/company/example" },
    { key: "github", value: "http://github.com/example" },
    { key: "github", value: "https://example.test/qa" },
    { key: "instagram", value: "https://instagram.com/example/post" },
  ] as const)("rejects invalid $key destinations", ({ key, value }) => {
    const copy = structuredClone(raw);
    copy.contact[key] = value;
    expect(() => parseCopyContent(copy)).toThrow(/valor válido/);
  });

  it("preserves allowed contact profiles and ignores non-editorial fields", () => {
    const copy = structuredClone(raw);
    copy.contact.email = " qa+public@example.test ";
    copy.contact.linkedin = "https://linkedin.com/in/qa-profile/";
    copy.contact.github = "https://github.com/qa";
    const withExtras = {
      ...copy,
      anchors: { contact: "/other-route" },
      strings: { ...copy.strings, en: { ...copy.strings.en, path: "/en" } },
    };
    expect(parseCopyContent(withExtras)).toMatchObject({
      contact: { ...copy.contact, email: "qa+public@example.test" },
    });
    expect(parseCopyContent(withExtras)).not.toHaveProperty("anchors");
    expect(parseCopyContent(withExtras).strings.en).not.toHaveProperty("path");
  });

  it("requires one plain, bounded value for every label in each language", () => {
    const copy = structuredClone(raw);
    copy.strings.en["nav.contact"] = "<b>contact</b>";
    expect(() => parseCopyContent(copy)).toThrow(/Link Contato \(en\)/);
    copy.strings.en["nav.contact"] = "N".repeat(
      copyTextLimit("nav.contact") + 1
    );
    expect(() => parseCopyContent(copy)).toThrow(/limite/);
    copy.strings.en["nav.contact"] = "";
    expect(() => parseCopyContent(copy)).toThrow(/preencha/);
  });

  it("requires a supported version, complete records and exact principle identities", () => {
    expect(() => parseCopyContent(null)).toThrow(/Formato/);
    expect(() => parseCopyContent({ ...raw, schemaVersion: 2 })).toThrow(
      /Versão/
    );
    expect(() =>
      parseCopyContent({ ...raw, principles: [1, 1, 2, 3, 4, 5] })
    ).toThrow(/ordem/);
    const moved = [...raw.principles].reverse();
    expect(parseCopyContent({ ...raw, principles: moved }).principles).toEqual(
      moved
    );
  });
});
