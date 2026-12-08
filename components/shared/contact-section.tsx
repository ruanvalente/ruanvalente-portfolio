import { Github, Linkedin, Mail } from "lucide-react";
import { SectionHeader } from "./section-header";
import { ContactForm } from "./contact-form";
import { CopyEmailButton } from "./copy-email-button";
import { SITE_EMAIL } from "@/lib/site";
import type { Translator } from "@/lib/i18n";

type ContactChannel = {
  label: string;
  value: string;
  href: string;
  icon: React.ReactNode;
};

export function ContactSection({ t }: { t: Translator }) {
  const channels: ContactChannel[] = [
    {
      label: t("contact.linkedin"),
      value: "linkedin.com/in/ruan-valente",
      href: "https://www.linkedin.com/in/ruan-valente",
      icon: <Linkedin size={24} aria-hidden="true" />,
    },
    {
      label: t("contact.github"),
      value: "github.com/ruanvalente",
      href: "https://github.com/ruanvalente",
      icon: <Github size={24} aria-hidden="true" />,
    },
  ];

  return (
    <section id="contact" className="section scroll-mt-16 py-20 lg:py-24">
      <div className="wrap">
        <SectionHeader
          eyebrow={t("contact.eyebrow")}
          title={t("contact.title")}
          accent
          align="left"
          subtitle={`${t("contact.subtitle")} ${t("contact.subtitle2")}`}
        />

        <div className="grid gap-6 md:grid-cols-2 md:items-start">
          <ContactForm />

          <div>
            <div className="grid gap-space-sm">
              <a
                href={`mailto:${SITE_EMAIL}`}
                className="group flex min-h-14 items-center gap-space-md border-b border-border/60 transition-colors hover:border-primary"
              >
                <span className="flex size-11 shrink-0 items-center justify-center text-primary">
                  <Mail size={24} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-label-md font-semibold text-foreground">
                    {t("contact.email")}
                  </span>
                  <span className="block w-full truncate text-body-sm text-muted-foreground transition-colors group-hover:text-primary">
                    {SITE_EMAIL}
                  </span>
                </span>
              </a>

              {channels.map((channel) => (
                <a
                  key={channel.label}
                  href={channel.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex min-h-14 items-center gap-space-md border-b border-border/60 transition-colors hover:border-primary"
                >
                  <span className="flex size-11 shrink-0 items-center justify-center text-primary">
                    {channel.icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-label-md font-semibold text-foreground">
                      {channel.label}
                    </span>
                    <span className="block w-full truncate text-body-sm text-muted-foreground transition-colors group-hover:text-primary">
                      {channel.value}
                    </span>
                  </span>
                </a>
              ))}
            </div>

            <div className="mt-space-md">
              <CopyEmailButton />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
