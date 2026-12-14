import Image from "next/image";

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
  showCopperArtwork = false,
}: {
  t: Translator;
  lang?: Language;
  catalog?: ProjectCatalog;
  showCopperArtwork?: boolean;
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
              decoration={
                showCopperArtwork && item.id === "vero-preco" ? (
                  <div className="flex justify-center border-t border-border/80 p-2">
                    <Image
                      src="/showcase-copper.svg"
                      alt=""
                      width={180}
                      height={168}
                      loading="lazy"
                      unoptimized
                      className="h-28 w-auto max-w-full object-contain sm:h-36"
                    />
                  </div>
                ) : null
              }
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
