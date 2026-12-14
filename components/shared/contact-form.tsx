"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";

import { buttonVariants } from "@/components/ui/button";
import { useLanguage } from "@/context/language-context";
import { SITE_EMAIL } from "@/lib/site";

export function buildMailto(
  name: string,
  email: string,
  message: string,
  recipient = SITE_EMAIL
) {
  const subject = encodeURIComponent(`Portfolio — ${name}`);
  const body = encodeURIComponent(
    `Name: ${name}\nEmail: ${email}\n\n${message}`
  );
  return `mailto:${recipient}?subject=${subject}&body=${body}`;
}

const FIELD_CLASS =
  "mt-2 flex min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

const subscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export function ContactForm({
  recipient = SITE_EMAIL,
  preview = false,
}: { recipient?: string; preview?: boolean } = {}) {
  const ready = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );
  const { t } = useLanguage();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  if (!ready) return null;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!preview)
      window.location.assign(buildMailto(name, email, message, recipient));
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-space-md">
      <div>
        <label htmlFor="contact-name" className="text-label-md text-foreground">
          {t("contact.form.name")}
        </label>
        <input
          id="contact-name"
          type="text"
          autoComplete="name"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={t("contact.form.namePlaceholder")}
          className={FIELD_CLASS}
        />
      </div>

      <div>
        <label
          htmlFor="contact-email"
          className="text-label-md text-foreground"
        >
          {t("contact.form.email")}
        </label>
        <input
          id="contact-email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder={t("contact.form.emailPlaceholder")}
          className={FIELD_CLASS}
        />
      </div>

      <div>
        <label
          htmlFor="contact-message"
          className="text-label-md text-foreground"
        >
          {t("contact.form.message")}
        </label>
        <textarea
          id="contact-message"
          rows={5}
          required
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder={t("contact.form.messagePlaceholder")}
          className={FIELD_CLASS}
        />
      </div>

      <div>
        <button
          type="submit"
          disabled={preview}
          className={buttonVariants({ variant: "default", size: "lg" })}
        >
          {t("contact.form.openMail")}
        </button>
      </div>
    </form>
  );
}
