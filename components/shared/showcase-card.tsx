import { ExternalLink } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { ShowcaseItem } from "@/constants/config";
import type { Translator } from "@/lib/i18n";
import { cn } from "@/lib/utils";

function repoName(href: string) {
  if (!URL.canParse(href)) return href;
  return new URL(href).pathname.split("/").filter(Boolean).pop() ?? href;
}

function BrowserMock() {
  return (
    <div
      aria-hidden="true"
      className="w-full max-w-sm rounded-md border border-border/80 bg-card p-3"
    >
      <div className="flex items-center gap-2 border-b border-border/60 pb-2">
        <span className="size-2 rounded-full bg-clay" />
        <span className="size-2 rounded-full bg-clay-deep" />
        <span className="size-2 rounded-full bg-muted-foreground/60" />
        <span className="ml-2 h-4 flex-1 rounded-sm bg-muted" />
      </div>
      <div className="mt-3 space-y-2">
        <div className="h-3 w-3/4 rounded-sm bg-muted" />
        <div className="h-3 w-1/2 rounded-sm bg-muted" />
        <div className="mt-4 h-8 w-24 rounded-sm bg-clay" />
      </div>
    </div>
  );
}

function PhoneMock() {
  return (
    <div
      aria-hidden="true"
      className="w-36 rounded-[1.5rem] border border-border/80 bg-card p-2"
    >
      <div className="mx-auto h-1.5 w-12 rounded-full bg-muted" />
      <div className="mt-3 space-y-2 px-1 pb-1">
        <div className="h-3 w-3/4 rounded-sm bg-muted" />
        <div className="h-3 w-1/2 rounded-sm bg-muted" />
        <div className="grid grid-cols-2 gap-2 pt-1">
          <span className="h-10 rounded-sm bg-clay/70" />
          <span className="h-10 rounded-sm bg-muted" />
          <span className="h-10 rounded-sm bg-muted" />
          <span className="h-10 rounded-sm bg-clay/70" />
        </div>
      </div>
    </div>
  );
}

function ShowcaseMock({ mock }: { mock: ShowcaseItem["mock"] }) {
  return (
    <div className="flex h-44 items-center justify-center overflow-hidden rounded-t-md bg-surface-container-low px-4">
      {mock === "browser" ? <BrowserMock /> : null}
      {mock === "phone" ? <PhoneMock /> : null}
    </div>
  );
}

export function ShowcaseCard({
  item,
  t,
  featured = false,
}: {
  item: ShowcaseItem;
  t: Translator;
  featured?: boolean;
}) {
  return (
    <Card
      className={cn(
        "flex h-full flex-col overflow-hidden border border-border/80 bg-card shadow-sm",
        featured && "md:col-span-2"
      )}
    >
      <ShowcaseMock mock={item.mock} />
      <CardHeader>
        <CardTitle className="text-headline-sm font-semibold text-primary">
          {item.title}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-grow">
        <p className="text-body-sm text-muted-foreground">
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
      </CardContent>
      <CardFooter>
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
      </CardFooter>
    </Card>
  );
}
