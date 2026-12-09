"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import type { VariantProps } from "class-variance-authority";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/context/language-context";
import { copyText } from "@/lib/clipboard";
import { SITE_EMAIL } from "@/lib/site";

type CopyEmailButtonProps = {
  size?: VariantProps<typeof buttonVariants>["size"];
  labelKey?: string;
  copiedKey?: string;
  statusFeedback?: boolean;
  className?: string;
};

export function CopyEmailButton({
  size = "default",
  labelKey = "contact.copy",
  copiedKey = "contact.copied",
  statusFeedback = false,
  className,
}: CopyEmailButtonProps) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    copyText(SITE_EMAIL).then(() => setCopied(true));
  }

  const label = statusFeedback || !copied ? t(labelKey) : t(copiedKey);

  return (
    <>
      <button
        type="button"
        onClick={handleCopy}
        {...(statusFeedback ? {} : { "aria-live": "polite" as const })}
        className={cn(buttonVariants({ variant: "outline", size, className }))}
      >
        {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        {label}
      </button>
      {statusFeedback ? (
        <span
          role="status"
          aria-live="polite"
          className="text-body-sm text-muted-foreground"
        >
          {copied ? t(copiedKey) : ""}
        </span>
      ) : null}
    </>
  );
}
