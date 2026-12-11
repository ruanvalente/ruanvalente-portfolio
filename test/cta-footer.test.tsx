import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type React from "react";

import { CtaSection } from "@/components/shared/cta-section";
import { Footer } from "@/components/shared/footer";
import { LanguageProvider } from "@/context/language-context";
import { SITE_EMAIL } from "@/lib/site";
import { createTranslator } from "@/lib/i18n";
import type { Language } from "@/types";

function renderWithLanguage(ui: React.ReactElement, lang: Language = "en") {
  return render(
    <LanguageProvider initialLanguage={lang}>{ui}</LanguageProvider>
  );
}

describe("CtaSection", () => {
  it("renders the prototype title in en", () => {
    renderWithLanguage(<CtaSection t={createTranslator("en")} />);
    expect(
      screen.getByRole("heading", {
        name: "Have a software project in mind?",
      })
    ).toBeInTheDocument();
  });

  it("renders the prototype title in pt-BR", () => {
    renderWithLanguage(<CtaSection t={createTranslator("pt-BR")} />, "pt-BR");
    expect(
      screen.getByRole("heading", {
        name: "Tem um projeto de software em mente?",
      })
    ).toBeInTheDocument();
  });

  it("renders the prototype subtitle and the three actions in a column", () => {
    renderWithLanguage(<CtaSection t={createTranslator("en")} />);
    expect(
      screen.getByText(
        "Based in Belém, Brazil. Open to collaborating on web and mobile applications, cloud solutions, and AI-powered products."
      )
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "More about me" })).toHaveAttribute(
      "href",
      "#about"
    );
    expect(
      screen.getByRole("button", { name: "Copy my email" })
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
    expect(screen.getByText(/All rights reserved\./)).toBeInTheDocument();
  });
});
