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
import { SectionReveal } from "@/components/shared/section-reveal";
import { createTranslator } from "@/lib/i18n";
import { profileForLanguage } from "@/lib/published-profile";
import type { Language } from "@/types";

export function PortfolioHome({ lang }: { lang: Language }) {
  const t = createTranslator(lang);
  const { copy, portrait } = profileForLanguage(lang);
  const enableCopperStudy =
    process.env.VERCEL_ENV === "preview" ||
    (!process.env.VERCEL_ENV && process.env.SHOWCASE_3D_SPIKE === "1");

  return (
    <main id="main" className="bg-background text-foreground">
      <HeroSection t={t} copy={copy} portrait={portrait} />
      <SectionReveal>
        <MarqueeSection t={t} lang={lang} />
      </SectionReveal>
      <SectionReveal>
        <ShowcaseSection
          t={t}
          lang={lang}
          enableCopperStudy={enableCopperStudy}
        />
      </SectionReveal>
      <SectionReveal>
        <ProjectsSection t={t} lang={lang} />
      </SectionReveal>
      <SectionReveal>
        <AboutSection t={t} copy={copy} />
      </SectionReveal>
      <ExperiencesSection lang={lang} t={t} revealOnScroll />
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
    </main>
  );
}
