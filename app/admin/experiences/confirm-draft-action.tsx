import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";

type ConfirmDraftActionProps = {
  label: string;
  message: string;
  confirmLabel: string;
  disabled: boolean;
  onConfirm: () => void;
};

const buttonClass = "h-auto min-h-11 whitespace-normal wrap-anywhere py-2";

export function ConfirmDraftAction({
  label,
  message,
  confirmLabel,
  disabled,
  onConfirm,
}: ConfirmDraftActionProps) {
  const [confirming, setConfirming] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);

  function cancelConfirmation() {
    setConfirming(false);
    requestAnimationFrame(() => trigger.current?.focus());
  }

  if (!confirming) {
    return (
      <Button
        ref={trigger}
        type="button"
        variant="outline"
        className={buttonClass}
        disabled={disabled}
        onClick={() => {
          setConfirming(true);
          requestAnimationFrame(() => cancel.current?.focus());
        }}
      >
        {label}
      </Button>
    );
  }

  return (
    <div role="group" aria-label={label} className="space-y-2 text-sm">
      <p>{message}</p>
      <div className="flex flex-wrap gap-2">
        <Button
          ref={cancel}
          type="button"
          variant="outline"
          className={buttonClass}
          onClick={cancelConfirmation}
        >
          Cancelar
        </Button>
        <Button
          type="button"
          variant="destructive"
          className={buttonClass}
          disabled={disabled}
          onClick={() => {
            cancelConfirmation();
            onConfirm();
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </div>
  );
}
