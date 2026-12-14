import copyData from "@/content/copy.json";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type React from "react";

import { CtaSection } from "@/components/shared/cta-section";
import { Footer } from "@/components/shared/footer";
import { LanguageProvider } from "@/context/language-context";
import { SITE_EMAIL } from "@/lib/site";
import { createTranslator } from "@/lib/i18n";
import type { Language } from "@/types";

const copyLabels = copyData.strings;

function renderWithLanguage(ui: React.ReactElement, lang: Language = "en") {
  return render(
    <LanguageProvider initialLanguage={lang}>{ui}</LanguageProvider>
  );
}

describe("CtaSection", () => {
  it("renders the published title in en", () => {
    renderWithLanguage(<CtaSection t={createTranslator("en")} />);
    expect(
      screen.getByRole("heading", {
        name: `${copyLabels.en["cta.titleSans"]} ${copyLabels.en["cta.titleSerif"]}`,
      })
    ).toBeInTheDocument();
  });

  it("renders the published title in pt-BR", () => {
    renderWithLanguage(<CtaSection t={createTranslator("pt-BR")} />, "pt-BR");
    expect(
      screen.getByRole("heading", {
        name: `${copyLabels["pt-BR"]["cta.titleSans"]} ${copyLabels["pt-BR"]["cta.titleSerif"]}`,
      })
    ).toBeInTheDocument();
  });

  it("renders the published subtitle and the three actions in a column", () => {
    renderWithLanguage(<CtaSection t={createTranslator("en")} />);
    expect(screen.getByText(copyLabels.en["cta.subtitle"])).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: copyLabels["en"]["cta.about"] })
    ).toHaveAttribute("href", "#about");
    expect(
      screen.getByRole("button", { name: copyLabels["en"]["cta.copy"] })
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: SITE_EMAIL })).toHaveAttribute(
      "href",
      `mailto:${SITE_EMAIL}`
    );
  });
});

describe("Footer", () => {
  it("renders the giant author name and the copyright", () => {
    const { container } = renderWithLanguage(<Footer />);
    expect(container.querySelector("footer p")).toHaveTextContent(
      "Ruan Valente"
    );
    expect(
      screen.getByText(
        (content, element) =>
          element?.tagName === "P" &&
          content.endsWith(copyLabels.en["footer.rights"])
      )
    ).toBeInTheDocument();
  });
});
