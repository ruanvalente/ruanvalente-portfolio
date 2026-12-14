import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ExperiencesSection } from "@/components/shared/experiences-section";
import { createTranslator } from "@/lib/i18n";

describe("Portfolio localization", () => {
  it.each([
    {
      language: "en",
      periods: [
        "Oct 2022 — Present",
        "Mar 2022 - Oct 2022",
        "Jul 2021 - Mar 2022",
        "Dec 2020 - Jul 2021",
        "Sep 2020 - Sep 2021",
      ],
    },
    {
      language: "pt-BR",
      periods: [
        "Out 2022 — Atual",
        "Mar 2022 - Out 2022",
        "Jul 2021 - Mar 2022",
        "Dez 2020 - Jul 2021",
        "Set 2020 - Set 2021",
      ],
    },
  ] as const)(
    "keeps the displayed career periods in $language",
    ({ language, periods }) => {
      render(
        <ExperiencesSection lang={language} t={createTranslator(language)} />
      );

      for (const period of periods) {
        expect(screen.getByText(period)).toBeInTheDocument();
      }
    }
  );
});
