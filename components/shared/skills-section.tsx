import { readPublishedTechnologies } from "@/lib/published-technologies";
import {
  catalogIndex,
  technologyName,
  type TechnologyCatalog,
} from "@/lib/technology-catalog";
import type { Language } from "@/types";
import { TechBadge } from "./techbadge";
import { SkillCard } from "./skill-card";
import { SectionHeader, SectionTitle } from "./section-header";
import type { Translator } from "@/lib/i18n";

export function SkillsSection({
  t,
  lang = "en",
  catalog = readPublishedTechnologies(),
}: {
  t: Translator;
  lang?: Language;
  catalog?: TechnologyCatalog;
}) {
  const index = catalogIndex(catalog.items);
  const featured = catalog.featured.flatMap((id) => index.get(id) ?? []);
  return (
    <section
      id="skills"
      data-screen="free"
      className="section scroll-mt-16 py-20 lg:py-24"
    >
      <div className="wrap grid gap-space-xl lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <SectionHeader
            pill={t("skills.pill")}
            title={
              <SectionTitle
                sans={t("skills.titleSans")}
                serif={t("skills.titleSerif")}
              />
            }
            subtitle={t("skills.subtitle")}
            align="left"
            className="mb-0"
          />
        </div>

        <div className="flex min-w-0 flex-col">
          <div
            data-ui="skills-matrix"
            className="grid grid-cols-1 gap-space-md sm:grid-cols-2"
          >
            {catalog.categories.map(({ id, name, description, items }) => (
              <SkillCard
                key={id}
                title={name[lang]}
                description={description[lang]}
                skills={items.flatMap((id) => {
                  const technology = index.get(id);
                  return technology ? [technologyName(technology, lang)] : [];
                })}
              />
            ))}
          </div>

          <div className="mt-space-md">
            <h3 className="mb-space-md font-serif text-xl italic text-foreground">
              {t("skills.stack")}
            </h3>
            <div className="flex flex-wrap gap-space-sm md:gap-space-md">
              {featured.map((item) => (
                <TechBadge
                  key={item.id}
                  name={technologyName(item, lang)}
                  icon={item.icon}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
