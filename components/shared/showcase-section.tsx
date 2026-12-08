import { SHOWCASE } from "@/constants/config";
import { ShowcaseCard } from "./showcase-card";
import { SectionHeader } from "./section-header";
import type { Translator } from "@/lib/i18n";

export function ShowcaseSection({ t }: { t: Translator }) {
  return (
    <section id="showcase" className="section scroll-mt-16 py-20 lg:py-24">
      <div className="wrap">
        <SectionHeader
          eyebrow={t("showcase.eyebrow")}
          title={t("showcase.title")}
          accent
          align="left"
          className="mb-space-lg"
        />

        <div className="grid gap-space-md md:grid-cols-2">
          {SHOWCASE.map((item, index) => (
            <ShowcaseCard
              key={item.id}
              item={item}
              t={t}
              featured={index === 0}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
