import { Mail } from "lucide-react";
import { FaGithub, FaInstagram, FaLinkedinIn } from "react-icons/fa6";
import { SectionHeader, SectionTitle } from "./section-header";
import { ContactForm } from "./contact-form";
import { CopyEmailButton } from "./copy-email-button";
import publishedCopy from "@/content/copy.json";
import { socialChannels, type ContactLinks } from "@/lib/copy-content";
import type { Translator } from "@/lib/i18n";

const channelIcons = {
  linkedin: FaLinkedinIn,
  github: FaGithub,
  instagram: FaInstagram,
};

export function ContactSection({
  t,
  contact = publishedCopy.contact,
  preview = false,
}: {
  t: Translator;
  contact?: ContactLinks;
  preview?: boolean;
}) {
  return (
    <section id="contact" className="section scroll-mt-16 py-20 lg:py-24">
      <div className="wrap wrap-anywhere">
        <SectionHeader
          eyebrow={t("contact.eyebrow")}
          title={
            <SectionTitle
              sans={t("contact.titleSans")}
              serif={t("contact.titleSerif")}
            />
          }
          align="left"
          subtitle={t("contact.subtitle")}
        />

        <div className="grid gap-6 md:grid-cols-2 md:items-start">
          <div>
            <ContactForm recipient={contact.email} preview={preview} />
          </div>

          <div>
            <div className="grid gap-space-sm">
              <a
                href={preview ? undefined : `mailto:${contact.email}`}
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
                    {contact.email}
                  </span>
                </span>
              </a>

              {socialChannels.map((key) => {
                const Icon = channelIcons[key];
                const href = contact[key];
                const value = href
                  .replace(/^https:\/\/(?:www\.)?/i, "")
                  .replace(/\/$/, "");
                const label = t(`contact.${key}`);
                const ariaLabel =
                  key === "instagram"
                    ? `${label} — ${value.split("/").at(-1)}`
                    : undefined;
                return (
                  <a
                    key={key}
                    href={preview ? undefined : href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={ariaLabel}
                    className="group flex min-h-14 items-center gap-space-md border-b border-border/60 transition-colors hover:border-primary"
                  >
                    <span className="flex size-11 shrink-0 items-center justify-center text-primary">
                      <Icon size={24} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-label-md font-semibold text-foreground">
                        {label}
                      </span>
                      <span className="block w-full truncate text-body-sm text-muted-foreground transition-colors group-hover:text-primary">
                        {value}
                      </span>
                    </span>
                  </a>
                );
              })}
            </div>

            <div className="mt-space-md">
              <CopyEmailButton email={contact.email} disabled={preview} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
