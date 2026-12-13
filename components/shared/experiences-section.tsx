import { readExperiences } from "@/lib/experiences";
import type { Language } from "@/types";
import { ExperienceCard } from "./experience-card";
import { SectionTitle } from "./section-header";
import type { Translator } from "@/lib/i18n";

function chunk<T>(items: T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    rows.push(items.slice(i, i + size));
  }
  return rows;
}

export function ExperiencesSection({
  lang,
  t,
  items = readExperiences(lang),
}: {
  lang: Language;
  t: Translator;
  items?: ReturnType<typeof readExperiences>;
}) {
  const rows = chunk(items, 2);

  return (
    <section
      id="experience"
      data-screen="free"
      className="section g2 scroll-mt-16 bg-surface-container py-20 max-[320px]:[--gut:12px] lg:py-24"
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
              className="grid grid-cols-1 gap-space-md md:grid-cols-2 md:gap-6"
            >
              {row.map((item) => (
                <li
                  key={item.id}
                  className="flex min-w-0 gap-space-md max-[320px]:gap-[8px]"
                >
                  <span
                    aria-hidden="true"
                    className="mt-space-lg flex size-4 shrink-0 items-center justify-center rounded-full border-2 border-primary bg-surface-container max-[320px]:size-[10px]"
                  >
                    <span className="size-1.5 rounded-full bg-primary max-[320px]:size-[3px]" />
                  </span>
                  <div className="min-w-0 flex-1">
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
