"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { useLanguage } from "@/context/language-context";
import { SITE_EMAIL } from "@/lib/site";

function fallbackCopy() {
  const textarea = document.createElement("textarea");
  textarea.value = SITE_EMAIL;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "absolute";
  textarea.style.left = "-9999px";
  document.body.appendChild(textarea);
  textarea.select();
  if (typeof document.execCommand === "function") {
    document.execCommand("copy");
  }
  document.body.removeChild(textarea);
}

export function CopyEmailButton() {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    const done = () => setCopied(true);
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(SITE_EMAIL).then(done, () => {
        fallbackCopy();
        done();
      });
    } else {
      fallbackCopy();
      done();
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-live="polite"
      className={buttonVariants({ variant: "outline", size: "default" })}
    >
      {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      {copied ? t("contact.copied") : t("contact.copy")}
    </button>
  );
}
