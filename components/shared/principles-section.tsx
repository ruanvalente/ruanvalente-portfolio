import { SectionHeader, SectionTitle } from "./section-header";
import type { Translator } from "@/lib/i18n";

const FOCUS_ITEMS = [
  "about.focus.item1",
  "about.focus.item2",
  "about.focus.item3",
  "about.focus.item4",
  "about.focus.item5",
  "about.focus.item6",
] as const;

export function PrinciplesSection({ t }: { t: Translator }) {
  return (
    <section id="principles" className="section scroll-mt-16 py-20 lg:py-24">
      <div className="wrap">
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
          {FOCUS_ITEMS.map((key, index) => (
            <li
              key={key}
              className="flex items-start gap-space-md border-t border-border/60 pt-space-md"
            >
              <span className="font-mono text-label-sm text-primary">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="text-body-md text-muted-foreground">
                {t(key)}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
