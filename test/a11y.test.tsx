import { render, waitFor } from "@testing-library/react";
import { axe } from "jest-axe";
import { describe, expect, it } from "vitest";
import userEvent from "@testing-library/user-event";
import type React from "react";

import { ProjectsSection } from "@/components/shared/projects-section";
import { Header } from "@/components/shared/header";
import { Footer } from "@/components/shared/footer";
import { HeroSection } from "@/components/shared/hero-section";
import { MarqueeSection } from "@/components/shared/marquee-section";
import { ShowcaseSection } from "@/components/shared/showcase-section";
import { AboutSection } from "@/components/shared/about-section";
import { SkillsSection } from "@/components/shared/skills-section";
import { ExperiencesSection } from "@/components/shared/experiences-section";
import { TechChallengeSection } from "@/components/shared/tech-challenge-section";
import { PrinciplesSection } from "@/components/shared/principles-section";
import { CtaSection } from "@/components/shared/cta-section";
import { ContactSection } from "@/components/shared/contact-section";
import { LanguageProvider } from "@/context/language-context";
import { ThemeProvider } from "@/context/theme-context";
import { createTranslator } from "@/lib/i18n";

function wrap(ui: React.ReactElement) {
  return (
    <ThemeProvider initialTheme="dark">
      <LanguageProvider initialLanguage="en">{ui}</LanguageProvider>
    </ThemeProvider>
  );
}

const t = createTranslator("en");

describe("axe accessibility audit", () => {
  it("header has no accessibility violations", async () => {
    const { container } = render(wrap(<Header />));
    expect(await axe(container)).toHaveNoViolations();
  });

  it("footer has no accessibility violations", async () => {
    const { container } = render(wrap(<Footer />));
    expect(await axe(container)).toHaveNoViolations();
  });

  it("hero section has no accessibility violations", async () => {
    const { container } = render(wrap(<HeroSection t={t} />));
    expect(await axe(container)).toHaveNoViolations();
  });

  it("marquee section has no accessibility violations", async () => {
    const { container } = render(wrap(<MarqueeSection t={t} />));
    expect(await axe(container)).toHaveNoViolations();
  });

  it("showcase section has no accessibility violations", async () => {
    const { container } = render(wrap(<ShowcaseSection t={t} />));
    expect(await axe(container)).toHaveNoViolations();
  });

  it("about section has no accessibility violations", async () => {
    const { container } = render(wrap(<AboutSection t={t} />));
    expect(await axe(container)).toHaveNoViolations();
  });

  it("skills section has no accessibility violations", async () => {
    const { container } = render(wrap(<SkillsSection t={t} />));
    expect(await axe(container)).toHaveNoViolations();
  });

  it("experience section has no accessibility violations", async () => {
    const { container } = render(wrap(<ExperiencesSection t={t} lang="en" />));
    expect(await axe(container)).toHaveNoViolations();
  });

  it("tech challenges section has no accessibility violations", async () => {
    const { container } = render(wrap(<TechChallengeSection t={t} />));
    expect(await axe(container)).toHaveNoViolations();
  });

  it("principles section has no accessibility violations", async () => {
    const { container } = render(wrap(<PrinciplesSection t={t} />));
    expect(await axe(container)).toHaveNoViolations();
  });

  it("cta section has no accessibility violations", async () => {
    const { container } = render(wrap(<CtaSection t={t} />));
    expect(await axe(container)).toHaveNoViolations();
  });

  it("contact section has no accessibility violations", async () => {
    const { container } = render(wrap(<ContactSection t={t} />));
    expect(await axe(container)).toHaveNoViolations();
  });

  it("projects section has no accessibility violations", async () => {
    const { container } = render(wrap(<ProjectsSection t={t} />));
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("header mobile menu", () => {
  it("opens and closes with aria-expanded, and closes on Escape", async () => {
    const user = userEvent.setup();
    const { container } = render(wrap(<Header />));
    const trigger = container.querySelector(
      "button[aria-controls='mobile-menu']"
    );
    const mobileMenu = container.querySelector("#mobile-menu");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(mobileMenu).toHaveAttribute("aria-hidden", "true");

    await user.click(trigger as Element);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(mobileMenu).toHaveAttribute("aria-hidden", "false");

    await user.keyboard("{Escape}");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(mobileMenu).toHaveAttribute("aria-hidden", "true");
    expect(document.activeElement).toBe(trigger);
  });

  it("closes when a navigation link is clicked", async () => {
    const user = userEvent.setup();
    const { container } = render(wrap(<Header />));
    const trigger = container.querySelector(
      "button[aria-controls='mobile-menu']"
    );
    const mobileMenu = container.querySelector("#mobile-menu");
    await user.click(trigger as Element);
    expect(mobileMenu).toHaveAttribute("aria-hidden", "false");

    await user.click(container.querySelector("#mobile-menu nav a") as Element);
    await waitFor(() =>
      expect(mobileMenu).toHaveAttribute("aria-hidden", "true")
    );
  });
});
