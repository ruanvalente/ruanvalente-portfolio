import { buttonVariants } from "@/components/ui/button";
import { SITE_EMAIL } from "@/lib/site";
import type { Translator } from "@/lib/i18n";

export function CtaSection({ t }: { t: Translator }) {
  return (
    <section id="cta" className="section scroll-mt-16 py-20 lg:py-24">
      <div className="wrap text-center">
        <h2 className="text-headline-lg-mobile font-semibold md:text-headline-lg">
          {t("cta.title")}
        </h2>
        <div className="mt-space-lg flex flex-wrap items-center justify-center gap-space-sm">
          <a
            href="#contact"
            className={buttonVariants({ variant: "default", size: "lg" })}
          >
            {t("hero.cta.contact")}
          </a>
          <a
            href={`mailto:${SITE_EMAIL}`}
            className={buttonVariants({ variant: "outline", size: "lg" })}
          >
            {SITE_EMAIL}
          </a>
        </div>
      </div>
    </section>
  );
}
