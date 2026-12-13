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
    requestAnimationFrame(() => {
      const button = trigger.current;
      if (button?.isConnected && button.getClientRects().length) {
        button.focus();
        return;
      }
      const editorTitle = document.getElementById("experience-editor-title");
      if (editorTitle?.getClientRects().length) {
        editorTitle.focus();
        return;
      }
      document.getElementById("experience-list-title")?.focus();
    });
  }

  return { open, show, close };
}
