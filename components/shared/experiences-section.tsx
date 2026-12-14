import { readExperiences } from "@/lib/experiences";
import type { Translator } from "@/lib/i18n";
import type { Language } from "@/types";

import { ExperienceCard } from "./experience-card";
import { ExperienceEntrance } from "./experience-entrance";
import styles from "./experiences-section.module.css";
import { SectionHeader, SectionTitle } from "./section-header";

const timelineId = "experience-timeline";

export function ExperiencesSection({
  lang,
  t,
  items = readExperiences(lang),
  revealOnScroll = false,
}: {
  lang: Language;
  t: Translator;
  items?: ReturnType<typeof readExperiences>;
  revealOnScroll?: boolean;
}) {
  return (
    <section
      id="experience"
      data-screen="free"
      className="section g2 scroll-mt-16 bg-surface-container py-20 max-[320px]:[--gut:12px] lg:py-24"
    >
      <div className="wrap wrap-anywhere">
        <SectionHeader
          align="left"
          eyebrow={t("experience.eyebrow")}
          title={
            <SectionTitle
              sans={t("experience.titleSans")}
              serif={t("experience.titleSerif")}
            />
          }
        />
        <ol
          id={timelineId}
          role="list"
          data-ui="career-path"
          className={styles.timeline}
        >
          {items.map((item) => (
            <li
              key={item.id}
              className={styles.entry}
              data-current={item.isCurrent || undefined}
            >
              <ExperienceCard
                title={item.title}
                company={item.company}
                period={item.period}
                previousRole={item.previousRole}
                description={item.description}
                technologies={item.technologies}
                isCurrent={item.isCurrent}
                currentLabel={t("experience.current")}
                detailsLabel={t("experience.details")}
              />
            </li>
          ))}
        </ol>
        {revealOnScroll && <ExperienceEntrance timelineId={timelineId} />}
      </div>
    </section>
  );
}
