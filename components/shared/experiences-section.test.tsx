import { render, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { readExperiences } from "@/lib/experiences";
import { createTranslator } from "@/lib/i18n";
import { ExperiencesSection } from "@/components/shared/experiences-section";

describe("ExperiencesSection", () => {
  it.each([
    [
      "en",
      "Software Engineering Experience",
      [
        "Mid-level Frontend Developer",
        "Frontend Developer II",
        "Junior Frontend Web Developer",
        "Junior Developer",
      ],
    ],
    [
      "pt-BR",
      "Experiência em Engenharia de Software",
      [
        "Desenvolvedor Frontend Pleno",
        "Desenvolvedor Frontend II",
        "Desenvolvedor Web Frontend JR",
        "Desenvolvedor Jr",
      ],
    ],
  ] as const)(
    "renders all experiences in order in %s",
    (lang, heading, roles) => {
      const { container } = render(
        <ExperiencesSection lang={lang} t={createTranslator(lang)} />
      );
      const section = within(
        container.querySelector<HTMLElement>("#experience")!
      );
      expect(
        section.getByRole("heading", { name: heading })
      ).toBeInTheDocument();
      expect(
        section
          .getAllByRole("heading", { level: 3 })
          .map((el) => el.textContent)
      ).toEqual(roles);
      const timeline = container.querySelector("ol[data-ui=career-path]");
      expect(timeline).toHaveAttribute("role", "list");
      expect(timeline?.children).toHaveLength(4);
      expect(timeline?.firstElementChild).toHaveAttribute(
        "data-current",
        "true"
      );
      expect(section.getByText("Compass UOL")).toBeInTheDocument();
      expect(
        section.getByText(lang === "en" ? "Current" : "Atual")
      ).toBeInTheDocument();
      expect(section.getByText("Jul 2021 - Mar 2022")).toBeInTheDocument();
    }
  );

  it("keeps the order of the items supplied by the editorial preview", () => {
    const lang = "pt-BR";
    const items = readExperiences(lang).slice(0, 2).reverse();
    const { getAllByRole } = render(
      <ExperiencesSection
        lang={lang}
        t={createTranslator(lang)}
        items={items}
      />
    );
    expect(
      getAllByRole("heading", { level: 3 }).map(
        (heading) => heading.textContent
      )
    ).toEqual(items.map(({ title }) => title));
  });
});
