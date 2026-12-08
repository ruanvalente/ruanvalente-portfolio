"use client";

import type { ReactNode } from "react";
import { domAnimation, LazyMotion, m, useReducedMotion } from "motion/react";

export function SectionReveal({ children }: { children: ReactNode }) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <LazyMotion features={domAnimation}>
      <m.div
        data-scroll-reveal
        initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={
          shouldReduceMotion
            ? { duration: 0 }
            : { duration: 0.55, ease: [0.22, 1, 0.36, 1] }
        }
      >
        {children}
      </m.div>
    </LazyMotion>
  );
}
