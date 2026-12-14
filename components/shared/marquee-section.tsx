import { readPublishedTechnologies } from "@/lib/published-technologies";
import {
  catalogIndex,
  technologyName,
  type TechnologyCatalog,
} from "@/lib/technology-catalog";
import type { Language } from "@/types";
import type { Translator } from "@/lib/i18n";

export function MarqueeSection({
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
      aria-label={t("marquee.label")}
      className="border-y border-border/60 py-5"
    >
      <div className="wrap">
        <ul className="flex flex-wrap items-center justify-center gap-x-5 gap-y-3 sm:gap-x-8">
          {featured.map((item) => (
            <li
              key={item.id}
              className="flex min-w-0 items-center gap-3 font-serif text-lg italic text-muted-foreground sm:gap-4"
            >
              <span
                aria-hidden="true"
                className="size-1.5 shrink-0 rounded-full bg-clay"
              />
              {technologyName(item, lang)}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
