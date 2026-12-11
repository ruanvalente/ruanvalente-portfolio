"use client";

import { useState, type ReactNode } from "react";

import type { ProjectDomain } from "@/constants/config";
import { useLanguage } from "@/context/language-context";

const DOMAINS = [
  "frontend",
  "fullstack",
  "backend",
  "mobile",
  "ai",
  "tools",
] as const satisfies readonly ProjectDomain[];

type CatalogEntry = { id: string; domain: ProjectDomain; content: ReactNode };

export function ProjectFilter({ entries }: { entries: CatalogEntry[] }) {
  const { t } = useLanguage();
  const [selected, setSelected] = useState<ProjectDomain | "all">("all");
  const domains = DOMAINS.filter((domain) =>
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
            className="min-h-11 rounded-full border border-border/80 px-4 text-label-md text-foreground focus-visible:outline-2 focus-visible:outline-primary aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          >
            {t(`projects.filter.${option}`)}
          </button>
        ))}
      </div>
      <ol>
        {entries.map(({ id, domain, content }) => (
          <li
            key={id}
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
