import { readTechnologyName } from "@/lib/published-technologies";
import type { Language } from "@/types";
import { ExternalLink } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { SectionHeader, SectionTitle } from "./section-header";
import { SectionReveal } from "./section-reveal";
import { displayedProjects, type ProjectCatalog } from "@/lib/project-catalog";
import { readPublishedProjects } from "@/lib/published-projects";
import { ProjectFilter } from "./project-filter";
import type { Translator } from "@/lib/i18n";

export function ProjectsSection({
  t,
  lang = "en",
  catalog = readPublishedProjects(),
}: {
  t: Translator;
  lang?: Language;
  catalog?: ProjectCatalog;
}) {
  const { regular, featured } = displayedProjects(catalog);
  return (
    <section id="projects" className="section scroll-mt-16 py-20 lg:py-24">
      <div className="wrap">
        <SectionReveal>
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
        </SectionReveal>

        <ProjectFilter
          entries={[
            ...regular.map((project) => ({
              id: project.id,
              domain: project.domain,
              content: (
                <div className="flex flex-col gap-space-sm md:flex-row md:items-baseline md:gap-space-md">
                  <div className="min-w-0 flex-1">
                    <h3 className="text-headline-sm font-semibold text-foreground wrap-anywhere">
                      {project.translations[lang].title}
                    </h3>
                    <p className="text-label-sm text-primary">
                      {t(`projects.filter.${project.domain}`)}
                    </p>
                    <p className="mt-space-xs text-body-sm text-muted-foreground wrap-anywhere">
                      {project.translations[lang].description}
                    </p>
                    <ul className="mt-space-sm flex flex-wrap gap-space-xs">
                      {project.technologies.map((tag) => (
                        <li key={tag}>
                          <Badge
                            variant="outline"
                            className="rounded-full border-border/80 text-on-surface-variant"
                          >
                            {readTechnologyName(tag, lang)}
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
                          aria-label={`${project.translations[lang].title} — ${t(`projects.link.${link.kind}`)}`}
                          className="inline-flex min-h-11 items-center gap-1 rounded-sm font-medium text-primary transition-colors hover:underline"
                        >
                          {t(`projects.link.${link.kind}`)}
                          <ExternalLink size={16} aria-hidden="true" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ),
            })),
            ...featured.map((project) => ({
              id: project.id,
              domain: project.domain,
              content: (
                <a
                  href={`#showcase-${project.id}`}
                  className="inline-flex min-h-11 items-center gap-space-sm rounded-sm font-medium text-primary wrap-anywhere hover:underline"
                >
                  {project.translations[lang].title}{" "}
                  <span className="text-label-sm text-muted-foreground">
                    {t(`projects.filter.${project.domain}`)}
                  </span>
                </a>
              ),
            })),
          ]}
        />

        <SectionReveal>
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
        </SectionReveal>
      </div>
    </section>
  );
}
