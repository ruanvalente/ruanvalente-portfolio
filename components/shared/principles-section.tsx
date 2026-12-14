import { SectionHeader, SectionTitle } from "./section-header";
import type { Translator } from "@/lib/i18n";

import { principleKey, type PortfolioCopy } from "@/lib/copy-content";
import publishedCopy from "@/content/copy.json";

export function PrinciplesSection({
  t,
  order = publishedCopy.principles as PortfolioCopy["principles"],
}: {
  t: Translator;
  order?: PortfolioCopy["principles"];
}) {
  return (
    <section id="principles" className="section scroll-mt-16 py-20 lg:py-24">
      <div className="wrap wrap-anywhere">
        <SectionHeader
          title={
            <SectionTitle
              sans={t("about.focus.titleSans")}
              serif={t("about.focus.titleSerif")}
            />
          }
          align="left"
          className="mb-space-lg"
        />

        <ol className="grid gap-space-md md:grid-cols-2">
          {order.map((id, index) => (
            <li
              key={id}
              className="flex items-start gap-space-md border-t border-border/60 pt-space-md"
            >
              <span className="font-mono text-label-sm text-primary">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="text-body-md text-muted-foreground">
                {t(principleKey(id))}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
