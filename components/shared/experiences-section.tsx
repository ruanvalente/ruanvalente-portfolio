import { EXPERIENCES } from "@/constants/config";
import { ExperienceCard } from "./experience-card";
import { SectionTitle } from "./section-header";
import { hasTranslation, translate, type Translator } from "@/lib/i18n";
import type { Language } from "@/types";

const EXPERIENCE_FIELDS = [
  "title",
  "company",
  "period",
  "description",
] as const;

function getTranslatedExperience(index: number, t: Translator, lang: Language) {
  const otherLang: Language = lang === "pt-BR" ? "en" : "pt-BR";
  const translations = EXPERIENCE_FIELDS.map((field) => {
    const key = `experience.job${index}.${field}`;
    if (hasTranslation(lang, key)) return t(key);
    if (hasTranslation(otherLang, key)) return translate(otherLang, key);
    return EXPERIENCES[index][field];
  });

  const [title, company, period, description] = translations;

  return { title, company, period, description };
}

function chunk<T>(items: T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    rows.push(items.slice(i, i + size));
  }
  return rows;
}

export function ExperiencesSection({
  t,
  lang,
}: {
  t: Translator;
  lang: Language;
}) {
  const items = EXPERIENCES.map((experience, index) => ({
    ...getTranslatedExperience(index, t, lang),
    technologies: experience.technologies,
    index,
  }));

  const rows = chunk(items, 2);

  return (
    <section
      id="experience"
      data-screen="free"
      className="section g2 scroll-mt-16 bg-surface-container py-20 lg:py-24"
    >
      <div className="wrap flex flex-col gap-12 lg:gap-16">
        {rows.map((row, groupIndex) => (
          <div key={groupIndex} className="screen-group">
            {groupIndex === 0 ? (
              <header className="mb-space-lg">
                <p className="text-label-sm uppercase tracking-wide text-primary">
                  {t("experience.eyebrow")}
                </p>
                <h2 className="mt-space-sm text-headline-lg-mobile font-semibold md:text-headline-lg md:font-bold">
                  <SectionTitle
                    sans={t("experience.titleSans")}
                    serif={t("experience.titleSerif")}
                  />
                </h2>
              </header>
            ) : null}

            <ol
              data-ui="career-path"
              className="grid gap-space-md md:grid-cols-2 md:gap-6"
            >
              {row.map((item) => (
                <li key={item.index} className="flex gap-space-md">
                  <span
                    aria-hidden="true"
                    className="mt-space-lg flex size-4 shrink-0 items-center justify-center rounded-full border-2 border-primary bg-surface-container"
                  >
                    <span className="size-1.5 rounded-full bg-primary" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <ExperienceCard
                      title={item.title}
                      company={item.company}
                      period={item.period}
                      description={item.description}
                      technologies={item.technologies}
                      isCurrent={item.index === 0}
                      currentLabel={t("experience.current")}
                      detailsLabel={t("experience.details")}
                    />
                  </div>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </section>
  );
}
