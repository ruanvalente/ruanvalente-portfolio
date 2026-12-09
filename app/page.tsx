import { cookies } from "next/headers";

import { HeroSection } from "@/components/shared/hero-section";
import { MarqueeSection } from "@/components/shared/marquee-section";
import { ShowcaseSection } from "@/components/shared/showcase-section";
import { AboutSection } from "@/components/shared/about-section";
import { SkillsSection } from "@/components/shared/skills-section";
import { ExperiencesSection } from "@/components/shared/experiences-section";
import { ProjectsSection } from "@/components/shared/projects-section";
import { TechChallengeSection } from "@/components/shared/tech-challenge-section";
import { PrinciplesSection } from "@/components/shared/principles-section";
import { CtaSection } from "@/components/shared/cta-section";
import { ContactSection } from "@/components/shared/contact-section";
import { SectionReveal } from "@/components/shared/section-reveal";
import { createTranslator, getLanguage, LANGUAGE_COOKIE } from "@/lib/i18n";

export default async function Home() {
  const cookieStore = await cookies();
  const lang = getLanguage(cookieStore.get(LANGUAGE_COOKIE)?.value);
  const t = createTranslator(lang);

  return (
    <main id="main" className="bg-background text-foreground">
      <HeroSection t={t} />
      <SectionReveal>
        <MarqueeSection t={t} />
      </SectionReveal>
      <SectionReveal>
        <ShowcaseSection t={t} />
      </SectionReveal>
      <SectionReveal>
        <ProjectsSection t={t} />
      </SectionReveal>
      <SectionReveal>
        <AboutSection t={t} />
      </SectionReveal>
      <SectionReveal>
        <ExperiencesSection t={t} lang={lang} />
      </SectionReveal>
      <SectionReveal>
        <SkillsSection t={t} />
      </SectionReveal>
      <SectionReveal>
        <PrinciplesSection t={t} />
      </SectionReveal>
      <SectionReveal>
        <TechChallengeSection t={t} />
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
