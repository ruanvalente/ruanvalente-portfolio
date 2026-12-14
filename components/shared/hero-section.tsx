import { ArrowUpRight, Mail } from "lucide-react";
import Image from "next/image";
import { FaGithub, FaInstagram, FaLinkedinIn } from "react-icons/fa6";

import { buttonVariants } from "@/components/ui/button";
import publishedCopy from "@/content/copy.json";
import { SITE_AUTHOR, SITE_URL } from "@/lib/site";
import type { Translator } from "@/lib/i18n";
import type { ProfileCopy } from "@/lib/profile-content";

const SOCIAL_LINKS: {
  label: string;
  href: string;
  icon: React.ComponentType<{ size?: number; "aria-hidden"?: boolean }>;
  external: boolean;
}[] = [
  {
    label: "GitHub",
    href: publishedCopy.contact.github,
    icon: FaGithub,
    external: true,
  },
  {
    label: "LinkedIn",
    href: publishedCopy.contact.linkedin,
    icon: FaLinkedinIn,
    external: true,
  },
  {
    label: "hero.social.email",
    href: `mailto:${publishedCopy.contact.email}`,
    icon: Mail,
    external: false,
  },
  {
    label: "Instagram",
    href: publishedCopy.contact.instagram,
    icon: FaInstagram,
    external: true,
  },
  {
    label: "hero.social.portfolio",
    href: SITE_URL,
    icon: ArrowUpRight,
    external: true,
  },
];

export function HeroSection({
  t,
  copy,
  portrait,
}: {
  t: Translator;
  copy: ProfileCopy;
  portrait: string;
}) {
  const metrics = [
    {
      value: t("hero.metrics.years.value"),
      label: t("hero.metrics.years.label"),
    },
    {
      value: t("hero.metrics.specialty.value"),
      label: t("hero.metrics.specialty.label"),
    },
    {
      value: t("hero.metrics.growth.value"),
      label: t("hero.metrics.growth.label"),
    },
  ];

  return (
    <section
      id="hero"
      data-enter="true"
      className="hero flex min-h-[100svh] flex-col pb-16 pt-32"
    >
      <div className="wrap">
        <div className="hero-text flex flex-col justify-center gap-space-lg">
          <div className="grid grid-cols-1 items-start gap-space-md wide:grid-cols-[1.15fr_0.85fr] md:gap-6 max-md:flex max-md:flex-col max-md:gap-0">
            <div className="max-md:contents">
              <p className="inline-flex w-fit items-center gap-space-sm rounded-full border border-border/80 px-3 py-1 text-label-sm text-foreground max-md:order-1">
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full bg-clay"
                />
                {t("hero.status")}
              </p>
              <p className="text-label-md text-muted-foreground max-md:order-2">
                {t("hero.hello")}
              </p>
              <h1 className="mt-space-sm text-display max-md:order-3">
                <span className="block text-foreground">{SITE_AUTHOR}</span>
                <span className="block font-serif italic text-primary">
                  {copy.role}
                </span>
              </h1>
              <p className="mt-space-sm hidden text-label-md text-primary md:block">
                {copy.subtitle}
              </p>
              <p className="mt-space-md max-w-2xl text-body-md text-muted-foreground sm:hidden md:text-body-lg max-md:order-5">
                {copy.mobileIntroduction}
              </p>
              <p className="mt-space-md hidden max-w-2xl text-body-md text-muted-foreground sm:block md:text-body-lg max-md:order-5">
                {copy.introduction}
              </p>

              <div
                data-enter-follow
                className="mt-space-md flex flex-wrap gap-space-sm max-md:order-6 max-md:w-full"
              >
                <a
                  href="#projects"
                  className={buttonVariants({
                    variant: "default",
                    size: "lg",
                    className: "max-[680px]:flex-1",
                  })}
                >
                  {t("hero.cta.projects")}
                </a>
                <a
                  href="#contact"
                  className={buttonVariants({
                    variant: "outline",
                    size: "lg",
                    className: "max-[680px]:flex-1",
                  })}
                >
                  {t("hero.cta.contact")}
                </a>
              </div>

              <ul className="mt-space-md hidden flex-wrap items-center gap-x-space-md gap-y-space-sm sm:flex max-md:order-7">
                {SOCIAL_LINKS.map(({ label, href, icon: Icon, external }) => (
                  <li key={label}>
                    <a
                      href={href}
                      aria-label={t(label)}
                      {...(external
                        ? { target: "_blank", rel: "noopener noreferrer" }
                        : {})}
                      className="inline-flex min-h-11 items-center gap-space-sm text-label-md text-muted-foreground transition-colors hover:text-primary"
                    >
                      <Icon size={18} aria-hidden={true} />
                      {t(label)}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <figure
              data-ui="portrait"
              className="relative mx-auto aspect-[4/4.4] w-full max-w-[300px] overflow-hidden rounded-full border border-border/80 bg-surface-container max-md:order-4 max-md:mt-space-md max-md:max-w-[300px]"
            >
              <Image
                src={portrait}
                alt={copy.portraitAlt}
                fill
                className="object-cover object-[center_22%]"
                priority
                quality={80}
                sizes="(max-width: 348px) calc(100vw - 3rem), 300px"
              />
            </figure>
          </div>

          <dl className="hidden grid-cols-1 gap-space-md border-t border-border/60 pt-space-md sm:grid sm:grid-cols-3">
            {metrics.map((metric) => (
              <div key={metric.label} className="flex flex-col">
                <dt className="order-2 text-label-sm text-muted-foreground">
                  {metric.label}
                </dt>
                <dd className="order-1 whitespace-pre-line text-body-md font-bold leading-snug text-foreground">
                  {metric.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
