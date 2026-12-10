import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ExperiencesSection } from "@/components/shared/experiences-section";
import { CHALLENGES, EXPERIENCES, PROJECT_LIST } from "@/constants/config";
import { createTranslator } from "@/lib/i18n";

describe("Portfolio localization", () => {
  it("keeps career fallback titles and periods in English", () => {
    expect(EXPERIENCES.map(({ title, period }) => [title, period])).toEqual([
      ["Frontend Mid-Level", "Oct 2022 - Present"],
      ["Frontend Developer II", "Jul 2021 - Oct 2022"],
      ["Frontend Developer JR", "Dec 2020 - Jul 2021"],
      ["Junior Frontend Developer", "Sep 2018 - Nov 2020"],
    ]);
  });

  it.each([
    {
      language: "en",
      periods: [
        "2022 — Present",
        "Jul 2021 - Oct 2022",
        "Dec 2020 - Jul 2021",
        "Sep 2020 - Nov 2020",
      ],
    },
    {
      language: "pt-BR",
      periods: [
        "2022 — Atual",
        "Jul 2021 - Out 2022",
        "Dez 2020 - Jul 2021",
        "Set 2020 - Nov 2020",
      ],
    },
  ] as const)(
    "keeps the displayed career periods in $language",
    ({ language, periods }) => {
      render(
        <ExperiencesSection t={createTranslator(language)} lang={language} />
      );

      for (const period of periods) {
        expect(screen.getByText(period)).toBeInTheDocument();
      }
    }
  );

  it.each([
    ["DaisyUI Nuxt Application", "Tailwind", 1],
    ["MS Order Service", "TypeScript", 1],
    ["Book Challenge", "TypeScript", 2],
  ])("uses the canonical tag in %s", (title, tag, count) => {
    const listings = [...PROJECT_LIST, ...CHALLENGES].filter(
      (item) => item.title === title
    );

    expect(listings).toHaveLength(count);
    for (const item of listings) {
      expect(item.tags).toContain(tag);
    }
  });
});
