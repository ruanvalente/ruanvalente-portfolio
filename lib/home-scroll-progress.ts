export function homeScrollProgress(
  top: number,
  height: number,
  kind: "card" | "section" | "footer",
  gap = Infinity
): number {
  const start = height * (kind === "footer" ? 0.99 : 0.92);
  const span = Math.max(1, Math.min(height * 0.25, gap * 0.85));
  return (
    Math.round(Math.max(0, Math.min(1, (start - top) / span)) * 1000) / 1000
  );
}
