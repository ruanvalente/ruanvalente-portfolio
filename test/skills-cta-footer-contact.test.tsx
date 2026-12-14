import copyData from "@/content/copy.json";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type React from "react";
import { technologyCatalogFixture } from "@/test/fixtures/technology-catalog";

import { ContactSection } from "@/components/shared/contact-section";
import { CtaSection } from "@/components/shared/cta-section";
import { Footer } from "@/components/shared/footer";
import { SkillsSection } from "@/components/shared/skills-section";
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

describe("skills section", () => {
  it.each([
    ["en", "Areas of study and personal experimentation."],
    ["pt-BR", "Áreas de estudo e experimentação pessoal."],
  ] as const)(
    "identifies the AI skills as study in %s",
    (lang, description) => {
      const { container } = render(
        <SkillsSection
          t={createTranslator(lang)}
          lang={lang}
          catalog={technologyCatalogFixture()}
        />
      );
      expect(screen.getByText(description)).toBeInTheDocument();
      expect(container.querySelectorAll("article")).toHaveLength(1);
    }
  );

  it("renders the title in two segments with the serif accent on the last word", () => {
    const { container } = render(
      <SkillsSection
        t={createTranslator("en")}
        catalog={technologyCatalogFixture()}
      />
    );
    const heading = screen.getByRole("heading", {
      name: "Skills for product teams",
    });
    expect(heading).toBeInTheDocument();
    expect(heading.querySelector("span.font-serif.italic")).toHaveTextContent(
      "teams"
    );
    expect(container.querySelector("[data-ui='skills-matrix']")).toHaveClass(
      "sm:grid-cols-2"
    );
    expect(
      container.querySelector("[data-ui='skills-matrix']")
    ).not.toHaveClass("lg:grid-cols-3");
  });

  it("renders every skill as a pill and no icon inside the cards", () => {
    const { container } = render(
      <SkillsSection
        t={createTranslator("en")}
        catalog={technologyCatalogFixture()}
      />
    );
    expect(container.querySelectorAll("article svg")).toHaveLength(0);
    expect(screen.getByText("Web Accessibility")).toBeInTheDocument();
    expect(screen.getByText("AI Agents")).toBeInTheDocument();
    expect(screen.getByText("Agile Development")).toBeInTheDocument();
  });
});

describe("footer", () => {
  it("renders the giant name with Ruan in serif italic and Valente in bold sans", () => {
    const { container } = renderWithLanguage(<Footer />);
    const giant = container.querySelector("footer p");
    expect(giant).toHaveTextContent("Ruan Valente");
    expect(giant?.querySelector("span.font-serif.italic")).toHaveTextContent(
      "Ruan"
    );
    expect(giant?.querySelector("span.font-extrabold")).toHaveTextContent(
      "Valente"
    );
  });

  it("keeps footer navigation out of the simplified footer", () => {
    renderWithLanguage(<Footer />);
    expect(screen.queryByRole("navigation", { name: "Footer" })).toBeNull();
    expect(
      screen.getByRole("link", { name: copyLabels.en["footer.backToTop"] })
    ).toBeInTheDocument();
  });

  it("renders copyright without footer social links", () => {
    renderWithLanguage(<Footer />);
    expect(
      screen.getByText(
        (content, element) =>
          element?.tagName === "P" &&
          content.endsWith(copyLabels.en["footer.rights"])
      )
    ).toBeInTheDocument();
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });
});

describe("CTA copy button", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    const clipboard = (window.navigator as unknown as Record<string, unknown>)
      .clipboard;
    if (clipboard !== undefined) {
      delete (window.navigator as unknown as Record<string, unknown>).clipboard;
    }
  });

  it("copies SITE_EMAIL (the single canonical email) and announces it via role=status", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(window.navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    renderWithLanguage(<CtaSection t={createTranslator("en")} />);

    await user.click(
      screen.getByRole("button", { name: copyLabels["en"]["cta.copy"] })
    );

    expect(writeText).toHaveBeenCalledWith(SITE_EMAIL);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent(copyLabels["en"]["contact.copied"]);
  });

  it("keeps the CTA outline buttons opaque (bg-card, no bg-transparent)", () => {
    const { container } = renderWithLanguage(
      <CtaSection t={createTranslator("en")} />
    );

    const copyButton = screen.getByRole("button", {
      name: copyLabels["en"]["cta.copy"],
    });
    const emailPill = container.querySelector(`a[href="mailto:${SITE_EMAIL}"]`);
    expect(emailPill).not.toBeNull();
    for (const el of [copyButton, emailPill as Element]) {
      expect(el).toHaveClass("bg-card");
      expect(el).not.toHaveClass("bg-transparent");
    }
  });

  it("falls back to execCommand without navigator.clipboard", async () => {
    const user = userEvent.setup();
    delete (window.navigator as unknown as Record<string, unknown>).clipboard;
    const execCommand = vi.fn(() => true);
    document.execCommand = execCommand as typeof document.execCommand;
    renderWithLanguage(<CtaSection t={createTranslator("en")} />);

    await user.click(
      screen.getByRole("button", { name: copyLabels["en"]["cta.copy"] })
    );

    expect(execCommand).toHaveBeenCalledWith("copy");
    expect(screen.getByRole("status")).toHaveTextContent(
      copyLabels["en"]["contact.copied"]
    );
  });
});

describe("CTA triangle pattern", () => {
  it("renders the pattern as the first child of #cta", () => {
    const { container } = renderWithLanguage(
      <CtaSection t={createTranslator("en")} />
    );
    const cta = container.querySelector("#cta");
    const first = cta?.firstElementChild;
    expect(first?.tagName).toBe("DIV");
    expect(first).toHaveClass("cta-pattern", "tri-pattern");
    expect(first).toHaveAttribute("aria-hidden", "true");
  });

  it("keeps #cta positioned with the pattern clipped to the section", () => {
    const { container } = renderWithLanguage(
      <CtaSection t={createTranslator("en")} />
    );
    expect(container.querySelector("#cta")).toHaveClass(
      "relative",
      "overflow-hidden"
    );
  });

  it("renders no triangle pattern outside #cta", () => {
    const { container } = renderWithLanguage(
      <CtaSection t={createTranslator("en")} />
    );
    const patterns = container.querySelectorAll(".tri-pattern");
    expect(patterns).toHaveLength(1);
    expect(patterns[0].closest("#cta")).not.toBeNull();
  });

  it("keeps the section content after the pattern in the DOM", () => {
    const { container } = renderWithLanguage(
      <CtaSection t={createTranslator("en")} />
    );
    const cta = container.querySelector("#cta");
    expect(cta?.children).toHaveLength(2);
    expect(cta?.children[0]).toHaveClass("tri-pattern");
    expect(cta?.children[1]).toHaveClass("wrap");
    expect(
      screen.getByRole("heading", {
        name: `${copyLabels.en["cta.titleSans"]} ${copyLabels.en["cta.titleSerif"]}`,
      })
    ).toBeInTheDocument();
  });
});

describe("Instagram in contact", () => {
  it("renders Instagram as the third channel with its aria-label", () => {
    renderWithLanguage(<ContactSection t={createTranslator("en")} />);
    const link = screen.getByRole("link", {
      name: `${copyLabels.en["contact.instagram"]} — ${copyData.contact.instagram.replace(/\/$/, "").split("/").at(-1)}`,
    });
    expect(link).toHaveAttribute("href", copyData.contact.instagram);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(
      screen.getByText(
        copyData.contact.instagram
          .replace(/^https:\/\/(?:www\.)?/i, "")
          .replace(/\/$/, "")
      )
    ).toBeInTheDocument();
  });

  it("renders the Instagram label in pt-BR too", () => {
    renderWithLanguage(
      <ContactSection t={createTranslator("pt-BR")} />,
      "pt-BR"
    );
    expect(
      screen.getByRole("link", {
        name: `${copyLabels["pt-BR"]["contact.instagram"]} — ${copyData.contact.instagram.replace(/\/$/, "").split("/").at(-1)}`,
      })
    ).toBeInTheDocument();
  });
});
