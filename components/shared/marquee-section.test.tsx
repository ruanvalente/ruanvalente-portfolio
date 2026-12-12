import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";

import { MarqueeSection } from "@/components/shared/marquee-section";
import { TECH_BADGE } from "@/constants/config";
import { createTranslator } from "@/lib/i18n";

it.each([
  ["en", "Technologies I work with"],
  ["pt-BR", "Tecnologias com as quais trabalho"],
] as const)(
  "exposes a single complete technology list in %s",
  (language, label) => {
    render(<MarqueeSection t={createTranslator(language)} />);

    const section = screen.getByRole("region", { name: label });
    const list = within(section).getByRole("list");
    const items = within(list).getAllByRole("listitem");

    expect(items.map((item) => item.textContent)).toEqual(
      TECH_BADGE.map(({ name }) => name)
    );
    expect(section.querySelectorAll("li")).toHaveLength(TECH_BADGE.length);
  }
);
