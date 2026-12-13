import { useRef, useState, type MouseEvent } from "react";

export function usePreviewView() {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  function show(event: MouseEvent<HTMLButtonElement>) {
    trigger.current = event.currentTarget;
    setOpen(true);
    requestAnimationFrame(() =>
      document.getElementById("experience-preview-title")?.focus()
    );
  }

  function close() {
    setOpen(false);
    requestAnimationFrame(() => trigger.current?.focus());
  }

  return { open, show, close };
}
