import { ExternalLink } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { SectionHeader, SectionTitle } from "./section-header";
import { repoName } from "@/lib/repo-name";
import { PROJECT_LIST } from "@/constants/config";
import type { Translator } from "@/lib/i18n";

export function ProjectsSection({ t }: { t: Translator }) {
  return (
    <section id="projects" className="section scroll-mt-16 py-20 lg:py-24">
      <div className="wrap">
        <SectionHeader
          eyebrow={t("projects.eyebrow")}
          title={
            <SectionTitle
              sans={t("projects.titleSans")}
              serif={t("projects.titleSerif")}
            />
          }
          align="left"
          className="mb-space-lg"
        />

        <ol>
          {PROJECT_LIST.map((project, index) => (
            <li
              key={project.title}
              className="border-t border-border/60 py-space-md first:border-t-0 first:pt-0 md:py-space-lg"
            >
              <div className="flex flex-col gap-space-sm md:flex-row md:items-baseline md:gap-space-md">
                <span
                  aria-hidden="true"
                  className="font-mono text-label-sm text-primary"
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-headline-sm font-semibold text-foreground">
                    {project.title}
                  </h3>
                  <p className="mt-space-xs text-body-sm text-muted-foreground">
                    {t(project.descriptionKey)}
                  </p>
                  <ul className="mt-space-sm flex flex-wrap gap-space-xs">
                    {project.tags.map((tag) => (
                      <li key={tag}>
                        <Badge
                          variant="outline"
                          className="rounded-full border-border/80 text-on-surface-variant"
                        >
                          {tag}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                </div>
                <ul className="flex shrink-0 flex-wrap gap-space-md">
                  {project.links.map((link) => (
                    <li key={link.href}>
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${project.title} — ${repoName(link.href)}`}
                        className="inline-flex min-h-11 items-center gap-1 rounded-sm font-medium text-primary transition-colors hover:underline"
                      >
                        {t("projects.view")}
                        <ExternalLink size={16} aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-space-lg border-t border-border/60 pt-space-md lg:mt-space-xl lg:pt-space-lg">
          <a
            href="https://github.com/ruanvalente"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-1 rounded-sm text-primary transition-colors hover:underline"
          >
            {t("projects.viewmore")}
            <ExternalLink size={16} aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
