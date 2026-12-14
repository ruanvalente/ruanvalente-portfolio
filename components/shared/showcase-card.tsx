"use client";

import { ExternalLink } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { ShowcaseStudy } from "./showcase-study";
import { ShowcaseMock } from "./showcase-mocks";
import type { ShowcaseModel } from "@/lib/project-catalog";
import { useLanguage } from "@/context/language-context";

export function ShowcaseCard({
  item,
  showCopperStudy = false,
}: {
  item: ShowcaseModel;
  showCopperStudy?: boolean;
}) {
  const { t } = useLanguage();
  return (
    <article
      id={`showcase-${item.id}`}
      className="scroll-mt-20 grid gap-space-md overflow-hidden rounded-card border border-border/80 bg-card p-space-md shadow-xs lg:grid-cols-[minmax(280px,340px)_1fr] lg:p-space-lg"
    >
      <div className="order-2 flex flex-col lg:order-1">
        <h3 className="text-headline-sm font-semibold text-primary wrap-anywhere">
          {item.title}
        </h3>
        <p className="text-label-sm text-primary">
          {t(`projects.filter.${item.domain}`)}
        </p>
        <p className="mt-space-sm text-body-sm text-muted-foreground wrap-anywhere">
          {item.description}
        </p>
        <ul className="mt-space-md flex flex-wrap gap-space-xs">
          {item.tags.map((tag) => (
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
        <div className="mt-auto pt-space-md">
          {item.links.length ? (
            <ul className="flex flex-wrap gap-space-md">
              {item.links.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${item.title} — ${t(`projects.link.${link.kind}`)}`}
                    className="inline-flex min-h-11 items-center gap-1 rounded-sm font-medium text-primary transition-colors hover:underline"
                  >
                    {t(`projects.link.${link.kind}`)}
                    <ExternalLink size={16} aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-body-sm text-muted-foreground">
              {t("showcase.noLink")}
            </p>
          )}
        </div>
      </div>

      <div className="relative order-1 overflow-hidden rounded-card border border-border/80 bg-surface-container-low lg:order-2">
        <div
          aria-hidden="true"
          className="flex min-h-60 items-center justify-center p-4 sm:p-6"
        >
          <ShowcaseMock mock={item.mock} />
        </div>
        {showCopperStudy && <ShowcaseStudy />}
      </div>
    </article>
  );
}
