"use client";

import { useEffect, useRef } from "react";

import { useTheme } from "@/context/theme-context";
import { openingCopy, openingScrollLimit } from "@/lib/portfolio-opening";
import type { Language } from "@/types";

import styles from "./portfolio-opening.module.css";

const quotes = [
  {
    author: "Edsger Dijkstra",
    label: "EWD1175",
    href: "https://www.cs.utexas.edu/~EWD/transcriptions/EWD11xx/EWD1175.html",
    en: ["Simplicity", "is a necessary precondition for reliability."],
    "pt-BR": [
      "A simplicidade",
      "é uma condição necessária para a confiabilidade.",
    ],
  },
  {
    author: "Tim Berners-Lee",
    label: "W3C · 1997",
    href: "https://www.w3.org/press-releases/1997/ipo-announce/",
    en: ["The power of the Web", "is in its universality."],
    "pt-BR": ["O poder da Web", "está em sua universalidade."],
  },
  {
    author: "Margaret Hamilton",
    label: "MIT · 2009",
    href: "https://news.mit.edu/2009/apollo-vign-0717",
    en: ["There was no choice", "but to be pioneers."],
    "pt-BR": ["Não havia outra opção", "a não ser sermos pioneiros."],
  },
  {
    author: "Martin Fowler",
    label: "Refactoring",
    href: "https://www.informit.com/store/refactoring-improving-the-design-of-existing-code-9780134757711",
    en: ["Good programmers write code", "that humans can understand."],
    "pt-BR": [
      "Bons programadores escrevem código",
      "que pessoas conseguem entender.",
    ],
  },
  {
    author: "Alan Kay",
    label: "The Early History of Smalltalk",
    href: "https://archive.computerhistory.org/resources/access/text/2024/06/102739394-05-0001-acc.pdf#page=29",
    en: ["The best way to predict the future", "is to invent it."],
    "pt-BR": ["A melhor maneira de prever o futuro", "é inventá-lo."],
  },
] as const;

export const openingQuoteCount = quotes.length;

export function OpeningPanel({
  lang,
  quoteIndex,
  onDismiss,
}: {
  lang: Language;
  quoteIndex: number;
  onDismiss: (restore: boolean) => void;
}) {
  const panel = useRef<HTMLElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const { theme } = useTheme();
  const dark =
    theme === "dark" ||
    (theme === "system" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);
  const ribbon = dark
    ? "/opening/copper-dark.mp4"
    : "/opening/copper-light.mp4";
  const copy = openingCopy[lang];
  const quote = quotes[quoteIndex];
  const [first, second] = quote[lang];

  useEffect(() => {
    const element = panel.current;
    if (!element) return;

    document
      .querySelector("[data-home-hero]")
      ?.removeAttribute("data-opening-boot");
    const video = player.current;
    const startingScroll = window.scrollY;
    let held = false;
    let mediaReady =
      (video?.readyState ?? 0) >= HTMLMediaElement.HAVE_CURRENT_DATA;
    let timer = window.setTimeout(() => onDismiss(true), 4200);

    function onEnded() {
      if (held) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => onDismiss(true), 250);
    }
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

    function keepOpen() {
      held = true;
      window.clearTimeout(timer);
    }

    function onMediaReady() {
      mediaReady = true;
    }

    function onMediaFailure() {
      if (held) return;
      keepOpen();
      onDismiss(true);
    }

    function onStartupStall() {
      if (!mediaReady) onMediaFailure();
    }

    function onScroll() {
      if (Math.abs(window.scrollY - startingScroll) > openingScrollLimit)
        onDismiss(false);
    }
    function onFocus(event: FocusEvent) {
      if (!(event.target instanceof Node)) return;
      if (element?.contains(event.target)) keepOpen();
      else onDismiss(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onDismiss(true);
    }
    function onMotion(event: MediaQueryListEvent) {
      if (event.matches) onDismiss(true);
    }

    function onPointer(event: PointerEvent) {
      if (event.target instanceof Element && event.target.closest("figure"))
        keepOpen();
    }

    video?.addEventListener("loadeddata", onMediaReady, { once: true });
    video?.addEventListener("playing", onMediaReady, { once: true });
    video?.addEventListener("stalled", onStartupStall);
    video?.addEventListener("error", onMediaFailure);
    video?.addEventListener("ended", onEnded);
    if (video?.error) onMediaFailure();
    element.addEventListener("pointerdown", onPointer, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("focusin", onFocus);
    document.addEventListener("keydown", onKey);
    motion.addEventListener("change", onMotion);

    return () => {
      keepOpen();
      video?.removeEventListener("loadeddata", onMediaReady);
      video?.removeEventListener("playing", onMediaReady);
      video?.removeEventListener("stalled", onStartupStall);
      video?.removeEventListener("error", onMediaFailure);
      video?.removeEventListener("ended", onEnded);
      element.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("keydown", onKey);
      motion.removeEventListener("change", onMotion);
    };
  }, [onDismiss]);

  return (
    <aside
      ref={panel}
      aria-label={copy.label}
      data-portfolio-opening
      className={styles.panel}
    >
      <div className={`wrap ${styles.layout}`}>
        <div className={styles.toolbar}>
          <button
            type="button"
            className={styles.skip}
            onClick={() => onDismiss(true)}
          >
            {copy.skip}
          </button>
        </div>
        <figure className={styles.quote}>
          <p className={styles.eyebrow}>{copy.label}</p>
          <blockquote cite={quote.href}>
            <span>“{first}</span> <em>{second}”</em>
          </blockquote>
          <figcaption>
            <cite>{quote.author}</cite>
            <a
              href={quote.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${copy.source}: ${quote.label}`}
            >
              {quote.label}
            </a>
          </figcaption>
        </figure>
        {/* The locally hosted clip is purely decorative; the quote remains real text. */}
        <video
          ref={player}
          src={ribbon}
          width={dark ? 360 : 420}
          height={dark ? 268 : 304}
          className={styles.ribbon}
          muted
          autoPlay
          playsInline
          preload="none"
          aria-hidden="true"
          disablePictureInPicture
          tabIndex={-1}
        />
      </div>
    </aside>
  );
}
