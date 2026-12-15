"use client";

import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
} from "react";

import { buttonVariants } from "@/components/ui/button";
import { useLanguage } from "@/context/language-context";
import { DownloadCloudIcon, Menu, X } from "lucide-react";
import { LanguageToggle } from "@/components/ui/language-toggle";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { navigationLinks } from "@/lib/copy-navigation";
import { getResumePath } from "@/lib/getResume";

import styles from "./header.module.css";

function NavList({
  onNavigate,
  mobile = false,
}: {
  onNavigate?: (event: ReactMouseEvent<HTMLAnchorElement>) => void;
  mobile?: boolean;
}) {
  const { t } = useLanguage();

  return (
    <ul
      className={
        mobile
          ? "flex flex-col gap-space-md pt-space-md"
          : "flex items-center gap-4 xl:gap-5"
      }
    >
      {navigationLinks.map(({ key, href }) => (
        <li key={key}>
          <a
            href={href}
            onClick={onNavigate}
            className={
              mobile
                ? "flex min-h-11 items-center rounded-sm text-lg text-foreground/90 transition-colors hover:text-primary"
                : "flex min-h-11 items-center max-w-24 rounded-sm text-sm wrap-anywhere text-foreground/90 transition-colors hover:text-primary"
            }
          >
            {t(key)}
          </a>
        </li>
      ))}
    </ul>
  );
}

export function Header() {
  const { t, language } = useLanguage();
  const resumePath = getResumePath(language);
  const [menu, setMenu] = useState<"initial" | "open" | "closed">("initial");
  const menuOpen = menu === "open";
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  function handleMobileNavigate(event: ReactMouseEvent<HTMLAnchorElement>) {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    const href = event.currentTarget.getAttribute("href");
    const target = href?.startsWith("#")
      ? document.getElementById(href.slice(1))
      : null;

    if (href?.startsWith("#") && target) {
      event.preventDefault();
      window.location.hash = href;
      setMenu("closed");
      const reduceMotion = window.matchMedia?.(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      // Let the menu's exit animation finish before scrolling the page.
      window.setTimeout(
        () => {
          target.scrollIntoView({ behavior: "auto", block: "start" });
        },
        reduceMotion ? 0 : 200
      );
      return;
    }

    setMenu("closed");
  }

  useEffect(() => {
    if (!menuOpen) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenu("closed");
        triggerRef.current?.focus();
      }
    }

    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node;
      const clickedDropdownMenu =
        target instanceof Element &&
        target.closest("[data-language-menu], [data-theme-menu]");
      if (
        panelRef.current &&
        !panelRef.current.contains(target) &&
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        !clickedDropdownMenu
      ) {
        setMenu("closed");
      }
    }

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [menuOpen]);

  const resumeLink = (
    <a
      className={buttonVariants({
        variant: "default",
        size: "default",
        className: "h-11 min-w-11",
      })}
      href={resumePath}
      download
    >
      <span>{t("nav.resume")}</span>
      <DownloadCloudIcon aria-hidden="true" className="size-4" />
    </a>
  );

  return (
    <header className="nav fixed top-0 z-50 w-full border-b border-border/60 bg-background/95 backdrop-blur-md [--header-height:4rem]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:flex focus:min-h-11 focus:items-center focus:rounded-md focus:bg-primary focus:px-4 focus:text-primary-foreground focus:shadow-lg"
      >
        {t("nav.skip")}
      </a>
      <div className="wrap flex h-(--header-height) items-center justify-between gap-1 wide:gap-4">
        <a
          href="#top"
          className="flex min-h-11 min-w-0 items-center rounded-sm text-lg font-bold max-wide:leading-none max-wide:[overflow-wrap:anywhere] wide:shrink-0 wide:whitespace-nowrap xl:text-xl"
        >
          Ruan Valente
        </a>

        <nav aria-label={t("nav.primary")} className="hidden wide:block">
          <NavList />
        </nav>

        <div className="hidden shrink-0 items-center gap-2 wide:flex">
          <ThemeToggle />
          <LanguageToggle />
          {resumeLink}
        </div>

        <button
          ref={triggerRef}
          type="button"
          aria-label={menuOpen ? t("nav.close") : t("nav.menu")}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          onClick={() => setMenu(menuOpen ? "closed" : "open")}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md hover:bg-accent hover:text-accent-foreground wide:hidden"
        >
          {menuOpen ? (
            <X className="h-6 w-6" aria-hidden="true" />
          ) : (
            <Menu className="h-6 w-6" aria-hidden="true" />
          )}
        </button>
      </div>

      <div
        ref={panelRef}
        id="mobile-menu"
        aria-hidden={!menuOpen}
        inert={!menuOpen}
        className="absolute inset-x-0 top-full wide:hidden"
      >
        {menu !== "initial" && (
          <div className={styles.mobilePanel} data-open={menuOpen}>
            <div className="min-h-0 overflow-hidden">
              <div className="max-h-[calc(100dvh-var(--header-height))] overflow-y-auto overscroll-y-contain scroll-py-2 border-b border-border/60 bg-surface-dim">
                <div className="wrap py-space-md">
                  <div className="flex flex-wrap items-center gap-3">
                    <ThemeToggle />
                    <LanguageToggle />
                    {resumeLink}
                  </div>
                  <nav aria-label={t("nav.mobile")}>
                    <NavList mobile onNavigate={handleMobileNavigate} />
                  </nav>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
