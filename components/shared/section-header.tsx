import type React from "react";

import { cn } from "@/lib/utils";

interface SectionHeaderProps {
  eyebrow?: string;
  pill?: string;
  title: React.ReactNode;
  subtitle?: string;
  align?: "center" | "left";
  className?: string;
}

export function SectionTitle({ sans, serif }: { sans: string; serif: string }) {
  return (
    <>
      {sans} <span className="font-serif font-medium italic">{serif}</span>
    </>
  );
}

export function SectionHeader({
  eyebrow,
  pill,
  title,
  subtitle,
  align = "center",
  className,
}: SectionHeaderProps) {
  const centered = align === "center";

  return (
    <header className={cn("mb-space-xl", centered && "text-center", className)}>
      {pill ? (
        <p className="inline-flex rounded-full border border-border/80 bg-muted/50 px-3 py-1 text-label-sm text-muted-foreground">
          {pill}
        </p>
      ) : null}
      {eyebrow ? (
        <p className="text-label-sm uppercase tracking-wide text-primary">
          {eyebrow}
        </p>
      ) : null}
      <h2
        className={cn(
          "text-headline-lg-mobile font-semibold md:text-headline-lg md:font-bold",
          (pill || eyebrow) && "mt-space-sm"
        )}
      >
        {title}
      </h2>
      {subtitle ? (
        <p
          className={cn(
            "mt-space-md text-body-md text-muted-foreground md:text-body-lg",
            centered && "mx-auto max-w-2xl"
          )}
        >
          {subtitle}
        </p>
      ) : null}
    </header>
  );
}
