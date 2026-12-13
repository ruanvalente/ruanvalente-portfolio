import { describe, expect, it } from "vitest";

import { publishedExperienceDraft } from "@/lib/experiences";

import { comparePublication } from "./publication-changes";

const published = publishedExperienceDraft().experiences;
const draftFromPublished = () => structuredClone(published);

describe("publication changes", () => {
  it("does not list a new hidden record or unpublished translation as a change", () => {
    const draft = draftFromPublished();
    draft.push({
      ...draft[0],
      id: "only-in-draft",
      hidden: true,
      translations: {
        en: { title: "", description: "" },
        "pt-BR": { title: "", description: "" },
      },
    });
    expect(comparePublication(published, draft)).toEqual({
      changes: [],
      languages: [],
      missing: [],
      visibleCount: published.length,
    });
  });

  it("shows only changed bilingual and shared fields", () => {
    const draft = draftFromPublished();
    draft[0].translations.en.description = "Different English copy.";
    const result = comparePublication(published, draft);
    expect(result.languages).toEqual(["en"]);
    expect(result.changes[0].fields).toEqual([
      {
        label: "Descrição",
        before: published[0].translations.en.description,
        after: "Different English copy.",
        language: "en",
      },
    ]);

    draft[0].technologies = ["Cloud, Web", "Angular"];
    const both = comparePublication(published, draft);
    expect(both.languages).toEqual(["pt-BR", "en"]);
    expect(both.changes[0].fields).toContainEqual(
      expect.objectContaining({
        label: "Tecnologias",
        after: "Cloud, Web\nAngular",
      })
    );
  });

  it("shows positions, new entries, hidden entries and removals", () => {
    const [first, second, third, fourth] = draftFromPublished();
    const draft = [
      { ...second, id: "new-entry" },
      third,
      first,
      { ...fourth, hidden: true as const },
    ];
    const result = comparePublication(published, draft);
    expect(result.changes.map(({ id, kind }) => [id, kind])).toEqual([
      ["new-entry", "added"],
      [third.id, "edited"],
      [first.id, "edited"],
      [second.id, "removed"],
      [fourth.id, "hidden"],
    ]);
    expect(result.changes[0].fields[0]).toMatchObject({
      before: undefined,
      after: "1",
    });
    expect(result.changes[2].fields[0]).toMatchObject({
      before: "1",
      after: "3",
    });
    expect(result.changes[4].fields[0]).toMatchObject({
      before: "4",
      after: undefined,
    });
  });

  it("reports each missing language on visible entries", () => {
    const draft = draftFromPublished();
    draft[0].translations.en.title = "  ";
    draft[1].translations["pt-BR"].description = "";
    expect(comparePublication(published, draft).missing).toEqual([
      { id: draft[0].id, company: draft[0].company, language: "en" },
      { id: draft[1].id, company: draft[1].company, language: "pt-BR" },
    ]);
  });
});
