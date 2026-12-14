import { ArrowUpRight } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CopyEmailButton } from "./copy-email-button";
import { SITE_EMAIL } from "@/lib/site";
import type { Translator } from "@/lib/i18n";

export function CtaSection({
  t,
  email = SITE_EMAIL,
  preview = false,
}: {
  t: Translator;
  email?: string;
  preview?: boolean;
}) {
  return (
    <section
      id="cta"
      className="section relative scroll-mt-16 overflow-hidden py-20 lg:py-24"
    >
      <div className="cta-pattern tri-pattern" aria-hidden="true" />
      <div className="wrap text-center wrap-anywhere">
        <h2 className="text-headline-lg-mobile font-semibold md:text-headline-lg md:font-bold">
          <span className="block">{t("cta.titleSans")}</span>{" "}
          <span className="block font-serif font-medium italic">
            {t("cta.titleSerif")}
          </span>
        </h2>
        <p className="mx-auto mt-space-md max-w-[52ch] text-body-md text-muted-foreground md:text-body-lg">
          {t("cta.subtitle")}
        </p>
        <div className="mx-auto mt-space-lg flex max-w-md flex-col items-center gap-space-sm">
          <a
            href={preview ? undefined : "#about"}
            className={buttonVariants({
              variant: "default",
              size: "lg",
              className: "w-full sm:w-auto",
            })}
          >
            {t("cta.about")}
          </a>
          <span className="flex w-full flex-col items-center gap-space-xs sm:w-auto">
            <CopyEmailButton
              size="lg"
              labelKey="cta.copy"
              email={email}
              disabled={preview}
              className="bg-card"
            />
          </span>
          <a
            href={preview ? undefined : `mailto:${email}`}
            className={cn(
              buttonVariants({
                variant: "outline",
                size: "lg",
                className: "w-full break-all bg-card sm:w-auto sm:break-normal",
              })
            )}
          >
            {email}
            <ArrowUpRight aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
