import { OpeningBoot } from "@/components/shared/portfolio-opening/opening-boot";
import { PortfolioOpening } from "@/components/shared/portfolio-opening/portfolio-opening";
import { HeroSection } from "@/components/shared/hero-section";
import { MarqueeSection } from "@/components/shared/marquee-section";
import { ShowcaseSection } from "@/components/shared/showcase-section";
import { AboutSection } from "@/components/shared/about-section";
import { SkillsSection } from "@/components/shared/skills-section";
import { ExperiencesSection } from "@/components/shared/experiences-section";
import { ProjectsSection } from "@/components/shared/projects-section";
import { PrinciplesSection } from "@/components/shared/principles-section";
import { CtaSection } from "@/components/shared/cta-section";
import { ContactSection } from "@/components/shared/contact-section";
import { HomeScrollMotion } from "@/components/shared/home-scroll-motion";
import { SectionReveal } from "@/components/shared/section-reveal";
import { createTranslator } from "@/lib/i18n";
import { profileForLanguage } from "@/lib/published-profile";
import type { Language } from "@/types";

export function PortfolioHome({ lang }: { lang: Language }) {
  const t = createTranslator(lang);
  const { copy, portrait } = profileForLanguage(lang);

  return (
    <main id="main" className="bg-background text-foreground">
      <div className="relative" data-home-hero suppressHydrationWarning>
        <OpeningBoot lang={lang} />
        <HeroSection t={t} copy={copy} portrait={portrait} />
        <PortfolioOpening key={lang} lang={lang} />
      </div>
      <SectionReveal>
        <MarqueeSection t={t} lang={lang} />
      </SectionReveal>
      <ShowcaseSection t={t} lang={lang} />
      <ProjectsSection t={t} lang={lang} />
      <SectionReveal>
        <AboutSection t={t} copy={copy} />
      </SectionReveal>
      <ExperiencesSection lang={lang} t={t} />
      <SectionReveal>
        <SkillsSection t={t} lang={lang} />
      </SectionReveal>
      <SectionReveal>
        <PrinciplesSection t={t} />
      </SectionReveal>
      <SectionReveal>
        <CtaSection t={t} />
      </SectionReveal>
      <SectionReveal>
        <ContactSection t={t} />
      </SectionReveal>
      <HomeScrollMotion />
    </main>
  );
}
