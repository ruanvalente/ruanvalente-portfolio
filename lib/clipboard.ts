// Fallback for contexts without the async Clipboard API (non-secure
// context, older browser, or a rejected writeText call). Uses the
// deprecated document.execCommand("copy") behind a feature guard, with a
// temporary off-screen textarea holding the text to copy.
function fallbackCopy(text: string) {
  const textarea = document.createElement("textarea");
  textarea.value = text;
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

export function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text).then(
      () => undefined,
      () => fallbackCopy(text)
    );
  }
  fallbackCopy(text);
  return Promise.resolve();
}
