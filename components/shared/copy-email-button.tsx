"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import type { VariantProps } from "class-variance-authority";

import { buttonVariants } from "@/components/ui/button";
import { useLanguage } from "@/context/language-context";
import { copyText } from "@/lib/clipboard";
import { SITE_EMAIL } from "@/lib/site";
import { cn } from "@/lib/utils";

type CopyEmailButtonProps = {
  size?: VariantProps<typeof buttonVariants>["size"];
  labelKey?: string;
  className?: string;
  email?: string;
  disabled?: boolean;
};

export function CopyEmailButton({
  size = "default",
  labelKey = "contact.copy",
  className,
  email = SITE_EMAIL,
  disabled = false,
}: CopyEmailButtonProps) {
  const { t } = useLanguage();
  const [result, setResult] = useState<boolean | null>(null);
  const feedbackKey = result ? "contact.copied" : "contact.copyError";

  async function handleCopy() {
    setResult(await copyText(email));
  }

  return (
    <>
      <button
        type="button"
        onClick={handleCopy}
        disabled={disabled}
        className={cn(buttonVariants({ variant: "outline", size, className }))}
      >
        {result ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        {t(labelKey)}
      </button>
      <span role="status" className="block text-body-sm text-muted-foreground">
        {result === null ? "" : t(feedbackKey)}
      </span>
      {result === false && (
        <input
          aria-label={t("contact.copyAddress")}
          value={email}
          readOnly
          onFocus={(event) => event.currentTarget.select()}
          className="mt-2 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        />
      )}
    </>
  );
}
