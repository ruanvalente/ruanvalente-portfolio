import { render } from "@testing-library/react";
import { axe } from "jest-axe";
import { describe, expect, it } from "vitest";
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
import { ContactSection } from "@/components/shared/contact-section";
import { LanguageProvider } from "@/context/language-context";
import { createTranslator } from "@/lib/i18n";

function wrap(ui: React.ReactElement) {
  return <LanguageProvider initialLanguage="en">{ui}</LanguageProvider>;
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
    const { container } = render(wrap(<ExperiencesSection t={t} />));
    expect(await axe(container)).toHaveNoViolations();
  });

  it("tech challenges section has no accessibility violations", async () => {
    const { container } = render(wrap(<TechChallengeSection t={t} />));
    expect(await axe(container)).toHaveNoViolations();
  });

  it("contact section has no accessibility violations", async () => {
    const { container } = render(wrap(<ContactSection t={t} />));
    expect(await axe(container)).toHaveNoViolations();
  });

  it("projects section has no accessibility violations", async () => {
    const { container } = render(wrap(<ProjectsSection />));
    expect(await axe(container)).toHaveNoViolations();
  });
});
