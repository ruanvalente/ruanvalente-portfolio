"use client";

import { useEffect } from "react";

const entered = "data-experience-entered";

export function ExperienceEntrance({ timelineId }: { timelineId: string }) {
  useEffect(() => {
    const timeline = document.getElementById(timelineId);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!timeline || motion.matches || !window.IntersectionObserver) return;

    const observer = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        if (motion.matches || target.matches(":focus-within")) continue;
        target.setAttribute(entered, "");
      }
    });
    const items = Array.from(timeline.children);
    items.forEach((item) => observer.observe(item));

    function stop() {
      observer.disconnect();
      items.forEach((item) => item.removeAttribute(entered));
    }

    function updateMotion(event: MediaQueryListEvent) {
      if (event.matches) stop();
    }

    motion.addEventListener("change", updateMotion);
    return () => {
      motion.removeEventListener("change", updateMotion);
      stop();
    };
  }, [timelineId]);

  return null;
}
