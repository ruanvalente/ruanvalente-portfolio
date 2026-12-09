export function repoName(href: string) {
  if (!URL.canParse(href)) return href;
  return new URL(href).pathname.split("/").filter(Boolean).pop() ?? href;
}
