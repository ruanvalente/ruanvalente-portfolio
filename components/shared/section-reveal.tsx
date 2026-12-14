import type { ReactNode } from "react";

export function SectionReveal({ children }: { children: ReactNode }) {
  return <div data-scroll-reveal>{children}</div>;
}
