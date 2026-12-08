import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type React from "react";

import { ContactSection } from "@/components/shared/contact-section";
import { CtaSection } from "@/components/shared/cta-section";
import { Footer } from "@/components/shared/footer";
import { SkillsSection } from "@/components/shared/skills-section";
import { LanguageProvider } from "@/context/language-context";
import { SITE_EMAIL } from "@/lib/site";
import { createTranslator } from "@/lib/i18n";
import type { Language } from "@/types";

function renderWithLanguage(ui: React.ReactElement, lang: Language = "en") {
  return render(
    <LanguageProvider initialLanguage={lang}>{ui}</LanguageProvider>
  );
}

const DESCRIPTIONS_EN = [
  "Frontend fundamentals: markup, styling and TypeScript, with responsive, accessible interfaces.",
  "Frameworks used day to day to build web applications.",
  "LLM integration and AI agents in the product.",
  "Interfaces as systems: tokens, components and user-centered decisions.",
  "Build, test and delivery tools for the work.",
  "Performance, SEO, clean code and agile work.",
];

const DESCRIPTIONS_PT = [
  "Base do frontend: marcação, estilo e TypeScript, com interfaces responsivas e acessíveis.",
  "Frameworks usados no dia a dia para construir aplicações web.",
  "Integração de LLMs e agentes de IA no produto.",
  "Interfaces como sistemas: tokens, componentes e decisões centradas no usuário.",
  "Ferramentas de build, testes e entrega do trabalho.",
  "Performance, SEO, código limpo e trabalho ágil.",
];

describe("issue #27 skills section", () => {
  it.each([
    [
      "en",
      "✦ skills & expertise",
      "The full toolkit from my portfolio — no percentages, just the tools I actually build with, grouped the way I use them.",
      DESCRIPTIONS_EN,
    ],
    [
      "pt-BR",
      "✦ habilidades e expertise",
      "O kit completo do meu portfólio — sem porcentagens, só as ferramentas com as quais eu realmente construo, agrupadas do jeito que eu as uso.",
      DESCRIPTIONS_PT,
    ],
  ] as const)(
    "renders the pill, subtitle and one description per card in %s",
    (lang, pill, subtitle, descriptions) => {
      const { container } = render(
        <SkillsSection t={createTranslator(lang)} />
      );
      expect(screen.getByText(pill)).toBeInTheDocument();
      expect(screen.getByText(subtitle)).toBeInTheDocument();
      for (const description of descriptions) {
        expect(screen.getByText(description)).toBeInTheDocument();
      }
      expect(container.querySelectorAll("article")).toHaveLength(6);
    }
  );

  it("renders the title in two segments with the serif accent on the last word", () => {
    const { container } = render(<SkillsSection t={createTranslator("en")} />);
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
    const { container } = render(<SkillsSection t={createTranslator("en")} />);
    expect(container.querySelectorAll("article svg")).toHaveLength(0);
    expect(screen.getByText("Responsive Design")).toBeInTheDocument();
    expect(screen.getByText("Prompt Engineering")).toBeInTheDocument();
    expect(screen.getByText("Agile (Scrum/Kanban)")).toBeInTheDocument();
  });
});

describe("issue #27 footer", () => {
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

  it("renders the 6 navigation links with journal as an external link", () => {
    renderWithLanguage(<Footer />);
    for (const label of [
      "projects",
      "experience",
      "skills",
      "about",
      "contact",
    ]) {
      expect(screen.getByRole("link", { name: label })).toBeInTheDocument();
    }
    const journal = screen.getByRole("link", { name: "journal" });
    expect(journal).toHaveAttribute("href", "https://github.com/ruanvalente");
    expect(journal).toHaveAttribute("target", "_blank");
    expect(journal).toHaveAttribute("rel", "noopener");
  });

  it("renders 4 round social buttons including Instagram, plus copyright", () => {
    renderWithLanguage(<Footer />);
    expect(
      screen.getByRole("link", { name: "GitHub — ruanvalente" })
    ).toHaveAttribute("href", "https://github.com/ruanvalente");
    expect(
      screen.getByRole("link", { name: "Live portfolio" })
    ).toHaveAttribute("href", "https://ruanvalente-portfolio.vercel.app");
    expect(
      screen.getByRole("link", { name: "Email Ruan Valente" })
    ).toHaveAttribute("href", "mailto:contato.ruanvalente@gmail.com");
    expect(
      screen.getByRole("link", { name: "Instagram — ruanvalente96" })
    ).toHaveAttribute("href", "https://www.instagram.com/ruanvalente96");
    expect(screen.getByText(/All rights reserved\./)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Back to top/ })
    ).toBeInTheDocument();
  });
});

describe("issue #27 CTA copy button", () => {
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

    await user.click(screen.getByRole("button", { name: "Copy my email" }));

    expect(writeText).toHaveBeenCalledWith(SITE_EMAIL);
    expect(writeText).not.toHaveBeenCalledWith("ruanvalente.dev@gmail.com");
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Email copied");
  });

  it("keeps the CTA outline buttons opaque (bg-card, no bg-transparent)", () => {
    const { container } = renderWithLanguage(
      <CtaSection t={createTranslator("en")} />
    );

    const copyButton = screen.getByRole("button", { name: "Copy my email" });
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

    await user.click(screen.getByRole("button", { name: "Copy my email" }));

    expect(execCommand).toHaveBeenCalledWith("copy");
    expect(screen.getByRole("status")).toHaveTextContent("Email copied");
  });
});

describe("issue #27 CTA triangle pattern", () => {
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
      screen.getByRole("heading", { name: /Let's build something/ })
    ).toBeInTheDocument();
  });
});

describe("issue #27 Instagram in contact", () => {
  it("renders Instagram as the third channel with its aria-label", () => {
    renderWithLanguage(<ContactSection t={createTranslator("en")} />);
    const link = screen.getByRole("link", {
      name: "Instagram — ruanvalente96",
    });
    expect(link).toHaveAttribute(
      "href",
      "https://www.instagram.com/ruanvalente96"
    );
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByText("instagram.com/ruanvalente96")).toBeInTheDocument();
  });

  it("renders the Instagram label in pt-BR too", () => {
    renderWithLanguage(
      <ContactSection t={createTranslator("pt-BR")} />,
      "pt-BR"
    );
    expect(
      screen.getByRole("link", { name: "Instagram — ruanvalente96" })
    ).toBeInTheDocument();
  });
});
