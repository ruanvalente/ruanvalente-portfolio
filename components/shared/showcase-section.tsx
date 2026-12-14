import { readTechnologyName } from "@/lib/published-technologies";
import type { Language } from "@/types";
import { displayedProjects, type ProjectCatalog } from "@/lib/project-catalog";
import { readPublishedProjects } from "@/lib/published-projects";
import { ShowcaseCard } from "./showcase-card";
import { SectionHeader, SectionTitle } from "./section-header";
import type { Translator } from "@/lib/i18n";

export function ShowcaseSection({
  t,
  lang = "en",
  catalog = readPublishedProjects(),
  enableCopperStudy = false,
}: {
  t: Translator;
  lang?: Language;
  catalog?: ProjectCatalog;
  enableCopperStudy?: boolean;
}) {
  const { featured } = displayedProjects(catalog);
  return (
    <section id="showcase" className="section scroll-mt-16 py-20 lg:py-24">
      <div className="wrap">
        <SectionHeader
          eyebrow={t("showcase.eyebrow")}
          title={
            <SectionTitle
              sans={t("showcase.titleSans")}
              serif={t("showcase.titleSerif")}
            />
          }
          align="left"
          className="mb-space-lg"
        />

        <div className="grid gap-space-md">
          {featured.map((item) => (
            <ShowcaseCard
              key={item.id}
              showCopperStudy={item.id === "vero-preco" && enableCopperStudy}
              item={{
                id: item.id,
                domain: item.domain,
                mock: item.mock,
                links: item.links,
                ...item.translations[lang],
                tags: item.technologies.map((tag) =>
                  readTechnologyName(tag, lang)
                ),
              }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
