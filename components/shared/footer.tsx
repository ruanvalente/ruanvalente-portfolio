"use client";

import { BackToTopButton } from "@/components/ui/back-to-top-button";
import { useLanguage } from "@/context/language-context";

const CURRENT_YEAR = new Date().getFullYear();

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer id="footer" className="border-t border-border/60 bg-card">
      <div className="wrap">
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
