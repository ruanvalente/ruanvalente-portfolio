"use client";

import { BackToTopButton } from "@/components/ui/back-to-top-button";
import { useLanguage } from "@/context/language-context";

const CURRENT_YEAR = new Date().getFullYear();

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer
      id="footer"
      data-scroll-reveal
      className="border-t border-border/60 bg-card"
    >
      <div className="wrap">
        <p className="whitespace-nowrap pt-space-xl text-center text-[clamp(2.7rem,10.6vw,9.2rem)] leading-[0.98] tracking-[-0.03em] text-foreground">
          <span className="font-serif font-medium italic">Ruan</span>{" "}
          <span className="font-extrabold">Valente</span>
        </p>

        <p className="py-space-md text-center text-sm wrap-anywhere text-muted-foreground">
          {t("footer.signature")}
        </p>

        <div className="flex flex-col items-center gap-space-md border-t border-border/60 py-space-md md:flex-row md:flex-wrap md:items-center md:justify-between">
          <p className="text-sm wrap-anywhere text-muted-foreground md:text-base">
            © {CURRENT_YEAR} Ruan Valente. {t("footer.rights")}
          </p>
          <BackToTopButton />
        </div>
      </div>
    </footer>
  );
}
