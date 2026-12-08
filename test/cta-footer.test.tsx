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
    render(<CtaSection t={createTranslator("en")} />);
    expect(
      screen.getByRole("heading", { name: "That wasn't everything yet" })
    ).toBeInTheDocument();
  });

  it("renders the prototype title in pt-BR", () => {
    render(<CtaSection t={createTranslator("pt-BR")} />);
    expect(
      screen.getByRole("heading", { name: "Isso ainda não é tudo" })
    ).toBeInTheDocument();
  });

  it("links the primary button to #contact and the secondary to mailto", () => {
    render(<CtaSection t={createTranslator("en")} />);
    expect(screen.getByRole("link", { name: "Get in touch" })).toHaveAttribute(
      "href",
      "#contact"
    );
    expect(screen.getByRole("link", { name: SITE_EMAIL })).toHaveAttribute(
      "href",
      `mailto:${SITE_EMAIL}`
    );
  });
});

describe("Footer", () => {
  it("renders the giant author name above the copyright", () => {
    const { container } = renderWithLanguage(<Footer />);
    const name = container.querySelector("p[aria-hidden='true']");
    expect(name?.textContent).toBe("Ruan Valente");
    expect(name?.className).toContain("clamp(3rem,12vw,9rem)");
    expect(screen.getByText(/All rights reserved\./)).toBeInTheDocument();
  });
});
