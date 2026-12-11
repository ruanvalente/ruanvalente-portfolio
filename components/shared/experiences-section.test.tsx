import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EXPERIENCES } from "@/constants/config";
import { createTranslator, hasTranslation } from "@/lib/i18n";
import { ExperiencesSection } from "@/components/shared/experiences-section";

describe("ExperiencesSection", () => {
  it.each([
    ["en", "Mid-level Frontend Developer", "Software Engineering Experience"],
    [
      "pt-BR",
      "Desenvolvedor Frontend Pleno",
      "Experiência em Engenharia de Software",
    ],
  ] as const)(
    "renders the career path with complete translations in %s",
    (lang, role, heading) => {
      const t = createTranslator(lang);
      render(<ExperiencesSection t={t} />);

      expect(
        screen.getByRole("heading", { name: heading })
      ).toBeInTheDocument();
      expect(screen.getByRole("heading", { name: role })).toBeInTheDocument();

      for (const { id } of EXPERIENCES) {
        for (const field of ["title", "company", "period", "description"]) {
          expect(hasTranslation(lang, `experience.${id}.${field}`)).toBe(true);
        }
      }
    }
  );
});
