import { ArrowUpRight, Mail } from "lucide-react";
import Image from "next/image";
import { FaGithub, FaInstagram, FaLinkedinIn } from "react-icons/fa6";

import { buttonVariants } from "@/components/ui/button";
import publishedCopy from "@/content/copy.json";
import { SITE_AUTHOR, SITE_URL } from "@/lib/site";
import type { Translator } from "@/lib/i18n";
import type { ProfileCopy } from "@/lib/profile-content";

import styles from "./hero-section.module.css";

const actionClass =
  "h-auto min-h-12 max-w-full py-2 text-center whitespace-normal wrap-anywhere max-[680px]:flex-1";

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
    <section id="hero" className="pb-12 pt-24 sm:pb-16 sm:pt-32">
      <div className="wrap">
        <div className={styles.opening}>
          <div data-opening-copy className={styles.copy}>
            <p
              data-hero-motion
              className="mb-3 text-label-md text-muted-foreground"
            >
              {t("hero.hello")}
            </p>
            <h1 tabIndex={-1} className="wrap-anywhere">
              <span className={`block text-foreground ${styles.name}`}>
                {SITE_AUTHOR}
              </span>
              <span
                className={`block font-serif italic text-primary ${styles.role}`}
              >
                {copy.role}
              </span>
            </h1>
            <p className="mt-space-sm hidden text-label-md text-primary md:block">
              {copy.subtitle}
            </p>
            <p className="mt-space-md text-body-md text-muted-foreground sm:hidden">
              {copy.mobileIntroduction}
            </p>
            <p className="mt-space-md hidden max-w-prose text-body-lg text-muted-foreground sm:block">
              {copy.introduction}
            </p>
          </div>

          <figure
            data-opening-portrait
            data-ui="portrait"
            className={styles.portrait}
          >
            <div
              className={`${styles.picture} relative aspect-square overflow-hidden rounded-full border border-border/80 bg-surface-container`}
            >
              <Image
                src={portrait}
                alt={copy.portraitAlt}
                fill
                className="object-cover object-[center_22%]"
                priority
                quality={80}
                sizes="(min-width: 64rem) 320px, (min-width: 48rem) 34vw, (min-width: 23rem) min(38vw, 192px), 160px"
              />
            </div>
            <figcaption
              className={`${styles.badge} flex items-center gap-1.5 rounded-full border border-border/80 bg-surface px-2 py-1 text-center text-label-sm text-foreground wrap-anywhere sm:px-3`}
            >
              <span
                aria-hidden="true"
                className="size-2 shrink-0 rounded-full bg-clay"
              />
              {t("hero.status")}
            </figcaption>
          </figure>
        </div>

        <div data-hero-motion className="mt-7 flex flex-wrap gap-space-sm">
          <a
            href="#projects"
            className={buttonVariants({
              variant: "default",
              size: "lg",
              className: actionClass,
            })}
          >
            {t("hero.cta.projects")}
          </a>
          <a
            href="#contact"
            className={buttonVariants({
              variant: "outline",
              size: "lg",
              className: actionClass,
            })}
          >
            {t("hero.cta.contact")}
          </a>
        </div>

        <ul className="mt-space-md hidden flex-wrap items-center gap-x-space-md gap-y-space-sm sm:flex">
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

        <dl className="mt-8 hidden grid-cols-3 gap-space-md border-t border-border/60 pt-space-md sm:grid">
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
    </section>
  );
}
