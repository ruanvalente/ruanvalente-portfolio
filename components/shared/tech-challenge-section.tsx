import { ExternalLink } from "lucide-react";

import { SectionHeader, SectionTitle } from "./section-header";
import { CHALLENGES } from "@/constants/config";
import type { Translator } from "@/lib/i18n";

export function TechChallengeSection({ t }: { t: Translator }) {
  return (
    <section id="challenges" className="section scroll-mt-16 py-20 lg:py-24">
      <div className="wrap">
        <SectionHeader
          eyebrow={t("challenges.eyebrow")}
          title={
            <SectionTitle
              sans={t("challenges.titleSans")}
              serif={t("challenges.titleSerif")}
            />
          }
          align="left"
          className="mb-space-lg"
        />

        <ul>
          {CHALLENGES.map((challenge) => (
            <li
              key={challenge.link}
              className="border-t border-border/60 py-space-sm first:border-t-0 first:pt-0"
            >
              <div className="flex flex-wrap items-baseline gap-x-space-md gap-y-1">
                <h3 className="text-body-sm font-semibold text-foreground">
                  {challenge.title}
                </h3>
                <span className="text-body-sm text-muted-foreground">
                  {t(`challenges.category.${challenge.category}`)}
                </span>
                <a
                  href={challenge.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${challenge.title} — ${t("challenges.view")}`}
                  className="ml-auto inline-flex min-h-11 items-center gap-1 rounded-sm text-body-sm font-medium text-primary transition-colors hover:underline"
                >
                  {t("challenges.view")}
                  <ExternalLink size={16} aria-hidden="true" />
                </a>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
