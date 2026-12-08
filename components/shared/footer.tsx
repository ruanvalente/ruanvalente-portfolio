"use client";

import { BackToTopButton } from "@/components/ui/back-to-top-button";
import { useLanguage } from "@/context/language-context";
import { SITE_AUTHOR } from "@/lib/site";

const CURRENT_YEAR = new Date().getFullYear();

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer id="footer" className="border-t border-border/60 bg-card">
      <div className="wrap">
        <p
          aria-hidden="true"
          className="select-none whitespace-nowrap pt-space-lg text-[clamp(3rem,12vw,9rem)] font-semibold leading-none text-foreground"
        >
          {SITE_AUTHOR}
        </p>
        <div className="flex flex-col items-start gap-space-md py-space-md md:flex-row md:items-center md:justify-between">
          <p className="text-sm text-muted-foreground md:text-base">
            © {CURRENT_YEAR} Ruan Valente. {t("footer.rights")}
          </p>
          <BackToTopButton />
        </div>
      </div>
    </footer>
  );
}
