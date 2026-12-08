"use client";

import type { ReactNode } from "react";
import { domAnimation, LazyMotion, m, useReducedMotion } from "motion/react";

export function SectionReveal({ children }: { children: ReactNode }) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <LazyMotion features={domAnimation}>
      <m.div
        data-scroll-reveal
        initial={shouldReduceMotion ? false : { y: 20 }}
        whileInView={{ y: 0 }}
        viewport={{ once: true, amount: "some" }}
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
