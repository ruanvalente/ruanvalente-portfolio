"use client";

import { ArrowUpRight, Github, Instagram, Mail } from "lucide-react";

import { BackToTopButton } from "@/components/ui/back-to-top-button";
import { useLanguage } from "@/context/language-context";
import { INSTAGRAM_URL, SITE_EMAIL, SITE_URL } from "@/lib/site";

const CURRENT_YEAR = new Date().getFullYear();

const NAV_LINKS = [
  { label: "projects", href: "#projects", external: false },
  { label: "experience", href: "#experience", external: false },
  { label: "skills", href: "#skills", external: false },
  { label: "about", href: "#about", external: false },
  { label: "contact", href: "#contact", external: false },
  { label: "journal", href: "https://github.com/ruanvalente", external: true },
] as const;

const SOCIALS = [
  {
    label: "GitHub — ruanvalente",
    href: "https://github.com/ruanvalente",
    icon: Github,
  },
  { label: "Live portfolio", href: SITE_URL, icon: ArrowUpRight },
  { label: "Email Ruan Valente", href: `mailto:${SITE_EMAIL}`, icon: Mail },
  { label: "Instagram — ruanvalente96", href: INSTAGRAM_URL, icon: Instagram },
] as const;

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer id="footer" className="border-t border-border/60 bg-card">
      <div className="wrap">
        <p className="whitespace-nowrap pt-space-xl text-center text-[clamp(2.7rem,10.6vw,9.2rem)] leading-[0.98] tracking-[-0.03em] text-foreground">
          <span className="font-serif font-medium italic">Ruan</span>{" "}
          <span className="font-extrabold">Valente</span>
        </p>

        <div className="flex flex-col items-center gap-space-md border-t border-border/60 py-space-md md:flex-row md:flex-wrap md:items-center md:justify-between">
          <nav
            aria-label="Footer"
            className="flex flex-wrap items-center justify-center gap-x-space-md gap-y-1"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                {...(link.external
                  ? { target: "_blank", rel: "noopener" }
                  : {})}
                className="inline-flex min-h-10 items-center text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-space-sm">
            {SOCIALS.map(({ label, href, icon: Icon }) => (
              <a
                key={label}
                href={href}
                aria-label={label}
                {...(href.startsWith("http")
                  ? { target: "_blank", rel: "noopener" }
                  : {})}
                className="flex size-[42px] items-center justify-center rounded-full bg-muted text-muted-foreground transition-colors hover:text-foreground"
              >
                <Icon size={20} aria-hidden="true" />
              </a>
            ))}
          </div>

          <p className="text-sm text-muted-foreground md:text-base">
            © {CURRENT_YEAR} Ruan Valente. {t("footer.rights")}
          </p>
          <BackToTopButton />
        </div>
      </div>
    </footer>
  );
}
