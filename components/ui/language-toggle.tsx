"use client";

import type { MouseEvent } from "react";

import { buttonVariants } from "@/components/ui/button";
import { useLanguage } from "@/context/language-context";
import { getLanguageHref } from "@/lib/locale";

export function LanguageToggle() {
  const { language, t } = useLanguage();
  const destination = language === "en" ? "pt-BR" : "en";
  const shortLabel = destination === "en" ? "EN" : "PT";
  const labelKey =
    destination === "en" ? "language.english" : "language.portuguese";

  function preserveSection(event: MouseEvent<HTMLAnchorElement>) {
    const { hash } = window.location;
    if (hash) event.currentTarget.href = getLanguageHref(destination, hash);
  }

  return (
    <a
      className={buttonVariants({
        variant: "outline",
        size: "icon",
        className: "h-11 w-11 border-border/80",
      })}
      href={getLanguageHref(destination)}
      hrefLang={destination}
      onClick={preserveSection}
      aria-label={`${shortLabel} — ${t("toggle.language")}: ${t(labelKey)}`}
    >
      {shortLabel}
    </a>
  );
}
