import { expect, it } from "vitest";

import { publishedExperienceDraft } from "@/lib/experiences";
import {
  experienceErrors,
  experienceStatus,
  firstInvalidExperience,
  moveExperience,
  newExperience,
  normalizeExperienceDraft,
  translationComplete,
} from "./experience-edits";

it("checks required shared fields while allowing incomplete translations", () => {
  const entry = newExperience("novo-cargo");
  expect(experienceErrors(entry)).toEqual({
    company: "Informe a empresa.",
    start: "Informe o mês inicial no formato AAAA-MM.",
  });
  expect(firstInvalidExperience([entry])).toBe(entry);
  entry.company = "Estúdio Horizonte";
  entry.period = { start: "2025-07", end: "2024-03" };
  expect(experienceErrors(entry)).toHaveProperty("end");
  entry.period.end = "2025-13";
  expect(experienceErrors(entry)).toHaveProperty(
    "end",
    "Use o formato AAAA-MM."
  );
  entry.period.end = "2026-01";
  expect(firstInvalidExperience([entry])).toBeUndefined();
  expect(translationComplete(entry, "pt-BR")).toBe(false);
  entry.translations["pt-BR"] = {
    title: "Designer",
    description: "Descrição em português.",
  };
  expect(translationComplete(entry, "pt-BR")).toBe(true);
  expect(translationComplete(entry, "en")).toBe(false);
});

it("moves entries without mutating the original and normalizes technologies only on save", () => {
  const content = publishedExperienceDraft();
  const entries = content.experiences;
  const next = moveExperience(entries, "celk", -1);
  expect(next[0].id).toBe("celk");
  expect(entries[0].id).toBe("compass");
  expect(moveExperience(entries, "compass", -1)).toBe(entries);
  expect(moveExperience(entries, "iago", 1)).toBe(entries);
  expect(moveExperience(entries, "unknown", 1)).toBe(entries);
  const entry = {
    ...entries[0],
    technologies: [" React ", "", "  ", "TypeScript"],
  };
  expect(
    normalizeExperienceDraft({ ...content, experiences: [entry] })
      .experiences[0].technologies
  ).toEqual(["React", "TypeScript"]);
  expect(entry.technologies).toHaveLength(4);
});

it("marks published only when position and contents match the live version", () => {
  const published = publishedExperienceDraft().experiences;
  expect(experienceStatus(published[0], 0, published)).toBe("published");
  expect(experienceStatus(published[0], 1, published)).toBe("draft");
  expect(
    experienceStatus({ ...published[0], hidden: true }, 0, published)
  ).toBe("draft");
  expect(experienceStatus(newExperience("novo"), 4, published)).toBe("draft");
  const previous = published[1];
  expect(translationComplete(previous, "pt-BR")).toBe(true);
  expect(
    translationComplete(
      {
        ...previous,
        previousRole: {
          ...previous.previousRole!,
          title: { en: "", "pt-BR": "" },
        },
      },
      "pt-BR"
    )
  ).toBe(false);
});
