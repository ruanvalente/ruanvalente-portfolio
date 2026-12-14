"use client";

import { useState, type ReactNode } from "react";

import { projectDomains, type ProjectDomain } from "@/lib/project-catalog";
import { useLanguage } from "@/context/language-context";

type CatalogEntry = { id: string; domain: ProjectDomain; content: ReactNode };

export function ProjectFilter({ entries }: { entries: CatalogEntry[] }) {
  const { t } = useLanguage();
  const [selected, setSelected] = useState<ProjectDomain | "all">("all");
  const domains = projectDomains.filter((domain) =>
    entries.some((entry) => entry.domain === domain)
  );
  const options = ["all", ...domains] as const;

  return (
    <>
      <div
        role="group"
        aria-label={t("projects.filter.label")}
        className="mb-space-md flex flex-wrap gap-space-sm"
      >
        {options.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={selected === option}
            onClick={() => setSelected(option)}
            className="min-h-11 max-w-full rounded-full py-1 wrap-anywhere border border-border/80 px-4 text-label-md text-foreground focus-visible:outline-2 focus-visible:outline-primary aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          >
            {t(`projects.filter.${option}`)}
          </button>
        ))}
      </div>
      <ol>
        {entries.map(({ id, domain, content }) => (
          <li
            key={id}
            data-scroll-card
            hidden={selected !== "all" && domain !== selected}
            className="border-t border-border/60 py-space-md md:py-space-lg"
          >
            {content}
          </li>
        ))}
      </ol>
    </>
  );
}
