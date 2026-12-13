import { describe, expect, it } from "vitest";

import content from "@/content/experiences.json";
import {
  parseExperienceContent,
  parseExperienceDraft,
  readExperiences,
} from "@/lib/experiences";

describe("experience content", () => {
  it("preserves the JSON order and shared fields in both locales", () => {
    const en = readExperiences("en");
    const pt = readExperiences("pt-BR");
    expect(en.map(({ id }) => id)).toEqual([
      "compass",
      "celk",
      "sigtrans",
      "iago",
    ]);
    expect(
      pt.map(({ company, technologies }) => ({ company, technologies }))
    ).toEqual(
      en.map(({ company, technologies }) => ({ company, technologies }))
    );
    expect(en.map(({ period }) => period)).toEqual([
      "Oct 2022 — Present",
      "Mar 2022 - Oct 2022",
      "Dec 2020 - Jul 2021",
      "Sep 2020 - Sep 2021",
    ]);
    expect(pt.map(({ period }) => period)).toEqual([
      "Out 2022 — Atual",
      "Mar 2022 - Out 2022",
      "Dez 2020 - Jul 2021",
      "Set 2020 - Set 2021",
    ]);
    expect(en[1].previousRole).toEqual({
      title: "Frontend Developer",
      period: "Jul 2021 - Mar 2022",
    });
    expect(pt[1].previousRole).toEqual({
      title: "Desenvolvedor Frontend",
      period: "Jul 2021 - Mar 2022",
    });
    expect(pt.map(({ isCurrent }) => isCurrent)).toEqual([
      true,
      false,
      false,
      false,
    ]);
  });

  it("rejects malformed or unsupported root documents", () => {
    for (const value of [null, [], "not JSON", 1]) {
      expect(() => parseExperienceContent(value)).toThrow("at root");
    }
    expect(() =>
      parseExperienceContent({ ...content, schemaVersion: 2 })
    ).toThrow("at schemaVersion");
    expect(() =>
      parseExperienceContent({ ...content, experiences: [] })
    ).toThrow("at experiences");
  });

  it("identifies duplicate and malformed IDs", () => {
    const entries = structuredClone(content.experiences);
    const duplicate = { ...content, experiences: [...entries, entries[0]] };
    expect(() => parseExperienceContent(duplicate)).toThrow(
      "at experiences[4].id"
    );
    const invalid = {
      ...content,
      experiences: [{ ...entries[0], id: "Invalid ID" }],
    };
    expect(() => parseExperienceContent(invalid)).toThrow(
      "at experiences[0].id"
    );
  });

  it.each([
    [{ start: "2022-13", end: null }, "period.start"],
    [{ start: "2022-10", end: "2021-01" }, "period.end"],
    [{ start: "2022-10" }, "period.end"],
    [null, "period"],
  ])("rejects invalid periods at the affected field", (period, field) => {
    const current = { ...content.experiences[0], period };
    expect(() =>
      parseExperienceContent({ ...content, experiences: [current] })
    ).toThrow("at experiences.compass." + field);
  });

  it("reports missing translations by item, locale and field", () => {
    const current = structuredClone(content.experiences[0]);
    current.translations["pt-BR"].description = " ";
    expect(() =>
      parseExperienceContent({ ...content, experiences: [current] })
    ).toThrow("at experiences.compass.translations.pt-BR.description");
    const { en } = current.translations;
    expect(() =>
      parseExperienceContent({
        ...content,
        experiences: [{ ...current, translations: { en } }],
      })
    ).toThrow("at experiences.compass.translations.pt-BR");
  });

  it("validates shared text and technologies", () => {
    const current = structuredClone(content.experiences[0]);
    current.company = "";
    expect(() =>
      parseExperienceContent({ ...content, experiences: [current] })
    ).toThrow("at experiences.compass.company");
    const noList = {
      ...current,
      company: "Compass UOL",
      technologies: "React",
    };
    expect(() =>
      parseExperienceContent({ ...content, experiences: [noList] })
    ).toThrow("at experiences.compass.technologies");
    expect(() =>
      parseExperienceContent({
        ...content,
        experiences: [{ ...noList, technologies: ["React", ""] }],
      })
    ).toThrow("at experiences.compass.technologies[1]");
  });

  it("does not allow an open-ended previous role", () => {
    const celk = content.experiences.find(({ id }) => id === "celk")!;
    const previousRole = {
      ...celk.previousRole,
      period: { start: "2021-07", end: null },
    };
    expect(() =>
      parseExperienceContent({
        ...content,
        experiences: [{ ...celk, previousRole }],
      })
    ).toThrow("at experiences.celk.previousRole.period.end");
  });
});

it("persists hidden entries only in the private format and rejects invalid visibility", () => {
  const visible = { ...content.experiences[0], hidden: false };
  const hidden = { ...visible, hidden: true };
  const doc = { schemaVersion: 1, experiences: [hidden] };

  expect(parseExperienceDraft(doc).experiences[0].hidden).toBe(true);
  expect(
    parseExperienceDraft({ ...doc, experiences: [visible] }).experiences[0]
      .hidden
  ).toBeUndefined();
  expect(() =>
    parseExperienceDraft({
      ...doc,
      experiences: [{ ...hidden, hidden: "true" }],
    })
  ).toThrow("at experiences.compass.hidden");
  expect(() => parseExperienceContent(doc)).toThrow(
    "at experiences.compass.hidden"
  );
});
