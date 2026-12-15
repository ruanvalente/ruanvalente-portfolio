"use client";

import { useCallback, useEffect, useState } from "react";

import {
  openingQuoteKey,
  openingScrollLimit,
  pickOpeningQuote,
} from "@/lib/portfolio-opening";
import type { Language } from "@/types";

import { OpeningPanel, openingQuoteCount } from "./opening-panel";

function openingHero() {
  return document.querySelector<HTMLElement>("[data-home-hero]");
}

function autoEligible() {
  return (
    openingHero()?.hasAttribute("data-opening-boot") === true &&
    !window.location.hash &&
    window.scrollY <= openingScrollLimit &&
    document.activeElement === document.body &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function previousQuote() {
  try {
    return Number(window.localStorage.getItem(openingQuoteKey) ?? -1);
  } catch {
    return -1;
  }
}

function rememberQuote(quoteIndex: number) {
  try {
    window.localStorage.setItem(openingQuoteKey, String(quoteIndex));
  } catch {
    // The opening also works when storage is unavailable.
  }
}

export function PortfolioOpening({ lang }: { lang: Language }) {
  const [quoteIndex, setQuoteIndex] = useState<number | null>(null);

  const dismiss = useCallback((restore: boolean) => {
    const hero = openingHero();
    if (hero) hero.dataset.openingRevealed = "";
    const focusInside = document.activeElement?.closest(
      "[data-portfolio-opening]"
    );
    setQuoteIndex(null);
    if (restore && focusInside) {
      requestAnimationFrame(() => {
        if (document.activeElement === document.body) {
          hero
            ?.querySelector<HTMLElement>("h1")
            ?.focus({ preventScroll: true });
        }
      });
    }
  }, []);

  useEffect(() => {
    if (!autoEligible()) return;

    let running = true;
    queueMicrotask(() => {
      if (!running || !autoEligible()) return;

      const nextQuote = pickOpeningQuote(
        openingQuoteCount,
        previousQuote(),
        Math.random()
      );
      rememberQuote(nextQuote);
      setQuoteIndex(nextQuote);
    });

    return () => {
      running = false;
    };
  }, []);

  if (quoteIndex === null) return null;

  return (
    <OpeningPanel lang={lang} quoteIndex={quoteIndex} onDismiss={dismiss} />
  );
}
