import { readTechnologyName } from "@/lib/published-technologies";
import type { Language } from "@/types";
import { SHOWCASE } from "@/constants/config";
import { ShowcaseCard } from "./showcase-card";
import { SectionHeader, SectionTitle } from "./section-header";
import type { Translator } from "@/lib/i18n";

export function ShowcaseSection({
  t,
  lang = "en",
}: {
  t: Translator;
  lang?: Language;
}) {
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
          {SHOWCASE.map((item) => (
            <ShowcaseCard
              key={item.id}
              item={{
                ...item,
                tags: item.tags.map((tag) => readTechnologyName(tag, lang)),
              }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
