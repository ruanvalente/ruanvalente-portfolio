"use client";

import { ExternalLink } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { ShowcaseMock } from "./showcase-mocks";
import type { ShowcaseItem } from "@/constants/config";
import { useLanguage } from "@/context/language-context";

export function repoName(href: string) {
  if (!URL.canParse(href)) return href;
  return new URL(href).pathname.split("/").filter(Boolean).pop() ?? href;
}

export function ShowcaseCard({ item }: { item: ShowcaseItem }) {
  const { t } = useLanguage();
  return (
    <article className="grid gap-space-md overflow-hidden rounded-card border border-border/80 bg-card p-space-md shadow-sm lg:grid-cols-[minmax(280px,340px)_1fr] lg:p-space-lg">
      <div className="order-2 flex flex-col lg:order-1">
        <h3 className="text-headline-sm font-semibold text-primary">
          {item.title}
        </h3>
        <p className="mt-space-sm text-body-sm text-muted-foreground">
          {t(item.descriptionKey)}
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
          {item.links ? (
            <ul className="flex flex-wrap gap-space-md">
              {item.links.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${item.title} — ${repoName(link.href)}`}
                    className="inline-flex min-h-11 items-center gap-1 rounded-sm font-medium text-primary transition-colors hover:underline"
                  >
                    {repoName(link.href)}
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
          className="flex min-h-60 items-center justify-center p-4 sm:p-6 max-sm:pb-16"
        >
          <ShowcaseMock mock={item.mock} />
        </div>
        {item.links ? (
          <a
            href={item.links[0].href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${item.title} — ${t("projects.view")}`}
            className={buttonVariants({
              variant: "default",
              size: "sm",
              className: "absolute bottom-3 right-3 shadow-md",
            })}
          >
            {t("projects.view")}
            <ExternalLink size={16} aria-hidden="true" />
          </a>
        ) : null}
      </div>
    </article>
  );
}
