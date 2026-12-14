"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  openingCopy,
  openingQuoteKey,
  openingScrollLimit,
  openingSeenKey,
  pickOpeningQuote,
} from "@/lib/portfolio-opening";
import type { Language } from "@/types";

import type { OpeningPanel } from "./opening-panel";
import styles from "./portfolio-opening.module.css";

type ActiveOpening = {
  Panel: typeof OpeningPanel;
  quoteIndex: number;
  manual: boolean;
};

function autoEligible() {
  const connection = (
    navigator as Navigator & { connection?: { saveData?: boolean } }
  ).connection;
  if (
    document.visibilityState !== "visible" ||
    window.location.hash ||
    window.scrollY > openingScrollLimit ||
    connection?.saveData ||
    document.activeElement !== document.body
  ) {
    return false;
  }

  try {
    return window.sessionStorage.getItem(openingSeenKey) !== "1";
  } catch {
    return false;
  }
}

function rememberOpening(quoteIndex: number) {
  try {
    window.sessionStorage.setItem(openingSeenKey, "1");
    window.localStorage.setItem(openingQuoteKey, String(quoteIndex));
  } catch {
    return;
  }
}

function previousQuote() {
  try {
    return Number(window.localStorage.getItem(openingQuoteKey) ?? -1);
  } catch {
    return -1;
  }
}

const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function PortfolioOpening({ lang }: { lang: Language }) {
  const [opening, setOpening] = useState<ActiveOpening | null>(null);
  const sequence = useRef(0);
  const lastQuote = useRef<number | null>(null);
  const replay = useRef<HTMLButtonElement>(null);

  const show = useCallback(async (manual: boolean) => {
    if (reducedMotion() || (!manual && !autoEligible())) return;

    const attempt = ++sequence.current;
    const startedAt = performance.now();
    try {
      const { OpeningPanel, openingQuoteCount } =
        await import("./opening-panel");
      if (
        attempt !== sequence.current ||
        reducedMotion() ||
        (!manual && (!autoEligible() || performance.now() - startedAt > 1200))
      )
        return;

      if (manual) window.scrollTo({ top: 0, behavior: "instant" });
      const last = lastQuote.current ?? previousQuote();
      const quoteIndex = pickOpeningQuote(
        openingQuoteCount,
        last,
        Math.random()
      );
      lastQuote.current = quoteIndex;
      rememberOpening(quoteIndex);
      setOpening({ Panel: OpeningPanel, quoteIndex, manual });
    } catch {
      // A failed optional chunk must not delay or replace the Home.
    }
  }, []);

  const dismiss = useCallback(
    (restore: boolean) => {
      const focusInside = document.activeElement?.closest(
        "[data-portfolio-opening]"
      );
      setOpening(null);
      if (restore && focusInside) {
        requestAnimationFrame(() => {
          if (document.activeElement !== document.body) return;
          const heading = document.querySelector<HTMLElement>(
            "[data-home-hero] h1"
          );
          const target =
            opening?.manual && !reducedMotion() ? replay.current : heading;
          target?.focus();
        });
      }
    },
    [opening?.manual]
  );

  useEffect(() => {
    const callback = () => void show(false);
    const idle = typeof window.requestIdleCallback === "function";
    const id =
      autoEligible() && !reducedMotion()
        ? idle
          ? window.requestIdleCallback(callback, { timeout: 1100 })
          : window.setTimeout(callback, 420)
        : null;

    return () => {
      sequence.current += 1;
      if (id === null) return;
      if (idle) window.cancelIdleCallback(id);
      else window.clearTimeout(id);
    };
  }, [show]);

  const Panel = opening?.Panel;
  return (
    <>
      <div className={`wrap ${styles.replayRow}`}>
        <button
          ref={replay}
          onClick={() => void show(true)}
          type="button"
          className={styles.replay}
        >
          {openingCopy[lang].replay}
        </button>
      </div>
      {Panel && opening && (
        <Panel
          lang={lang}
          quoteIndex={opening.quoteIndex}
          manual={opening.manual}
          onDismiss={dismiss}
        />
      )}
    </>
  );
}
