"use client";

import { useEffect } from "react";

import { homeScrollProgress } from "@/lib/home-scroll-progress";

const opacityProperty = "--home-reveal-opacity";
const offsetProperty = "--home-reveal-offset";

type ScrollTarget = {
  element: HTMLElement;
  kind: Parameters<typeof homeScrollProgress>[2];
  progress: number;
};

function scrollTargets(home: HTMLElement): ScrollTarget[] {
  const targets = Array.from(
    home.querySelectorAll<HTMLElement>(
      "[data-scroll-card], [data-scroll-reveal]"
    ),
    (element): ScrollTarget => ({
      element,
      kind: element.hasAttribute("data-scroll-card") ? "card" : "section",
      progress: 1,
    })
  );
  const footer = document.querySelector<HTMLElement>(
    "#footer[data-scroll-reveal]"
  );
  if (footer) targets.push({ element: footer, kind: "footer", progress: 1 });
  return targets;
}

function clearMotion(element: HTMLElement) {
  element.style.removeProperty(opacityProperty);
  element.style.removeProperty(offsetProperty);
}

function paintMotion(target: ScrollTarget, progress: number) {
  if (progress === target.progress) return;

  target.progress = progress;
  const { element, kind } = target;
  if (progress === 1) {
    clearMotion(element);
    return;
  }
  const distance = kind === "card" ? 48 : 34;
  element.style.setProperty(opacityProperty, String(progress));
  element.style.setProperty(offsetProperty, `0 ${distance * (1 - progress)}px`);
}

export function HomeScrollMotion() {
  useEffect(() => {
    const home = document.getElementById("main");
    if (!home) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const targets = scrollTargets(home);
    const viewport = window.visualViewport;
    let frame = 0;
    let scrolling = false;

    function render() {
      frame = 0;
      if (motion.matches) return;

      const height = viewport?.height ?? document.documentElement.clientHeight;
      const origin = viewport?.offsetTop ?? 0;
      // These anchors stay in normal flow; only their child is animated.
      const visible = targets.filter(({ element }) => !element.hidden);
      const tops = visible.map(
        ({ element }) => element.getBoundingClientRect().top
      );
      visible.forEach((target, index) => {
        const next = visible[index + 1];
        const sameList =
          target.kind === "card" &&
          next?.kind === "card" &&
          next.element.parentElement === target.element.parentElement;
        const gap = sameList ? tops[index + 1] - tops[index] : undefined;
        const progress = homeScrollProgress(
          tops[index] - origin,
          height,
          target.kind,
          gap
        );
        paintMotion(target, progress);
      });
    }

    function schedule() {
      if (motion.matches || frame) return;
      scrolling ||= window.scrollY > 0;
      if (scrolling) frame = requestAnimationFrame(render);
    }

    const resize =
      typeof ResizeObserver === "undefined"
        ? undefined
        : new ResizeObserver(schedule);
    resize?.observe(home);
    const filter = new MutationObserver(schedule);
    filter.observe(home, { subtree: true, attributeFilter: ["hidden"] });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    viewport?.addEventListener("resize", schedule, { passive: true });
    motion.addEventListener("change", schedule);
    schedule();

    return () => {
      cancelAnimationFrame(frame);
      resize?.disconnect();
      filter.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      viewport?.removeEventListener("resize", schedule);
      motion.removeEventListener("change", schedule);
      targets.forEach(({ element }) => clearMotion(element));
    };
  }, []);

  return null;
}
