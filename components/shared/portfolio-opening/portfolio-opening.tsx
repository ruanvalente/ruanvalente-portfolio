"use client";

import { useCallback, useEffect, useState } from "react";

import {
  openingQuoteKey,
  openingScrollLimit,
  pickOpeningQuote,
} from "@/lib/portfolio-opening";
import type { Language } from "@/types";

import type { OpeningPanel } from "./opening-panel";

type ActiveOpening = {
  Panel: typeof OpeningPanel;
  quoteIndex: number;
};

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
  const [opening, setOpening] = useState<ActiveOpening | null>(null);

  const dismiss = useCallback((restore: boolean) => {
    const hero = openingHero();
    if (hero) hero.dataset.openingRevealed = "";
    const focusInside = document.activeElement?.closest(
      "[data-portfolio-opening]"
    );
    setOpening(null);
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
    void import("./opening-panel")
      .then(({ OpeningPanel, openingQuoteCount }) => {
        if (!running || !autoEligible()) return;

        const quoteIndex = pickOpeningQuote(
          openingQuoteCount,
          previousQuote(),
          Math.random()
        );
        rememberQuote(quoteIndex);
        setOpening({ Panel: OpeningPanel, quoteIndex });
      })
      .catch(() => {
        if (running) openingHero()?.removeAttribute("data-opening-boot");
      });

    return () => {
      running = false;
    };
  }, []);

  if (!opening) return null;

  return (
    <opening.Panel
      lang={lang}
      quoteIndex={opening.quoteIndex}
      onDismiss={dismiss}
    />
  );
}
