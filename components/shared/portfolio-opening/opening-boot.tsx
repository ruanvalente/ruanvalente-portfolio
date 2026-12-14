import { openingCopy } from "@/lib/portfolio-opening";
import type { Language } from "@/types";

import styles from "./portfolio-opening.module.css";

// Run before the hero can paint. If hydration is late, reveal the SSR page
// instead of starting the introduction after the visitor has already seen it.
const primeOpening = `(() => {
  try {
    const hero = document.currentScript.parentElement;
    if (location.hash || scrollY > 0 || document.visibilityState !== "visible" ||
        matchMedia("(prefers-reduced-motion: reduce)").matches || navigator.connection?.saveData) return;

    function release() {
      delete hero.dataset.openingBoot;
      removeEventListener("scroll", release);
      document.removeEventListener("focusin", release);
      document.removeEventListener("keydown", escape);
    }
    function escape(event) {
      if (event.key === "Escape") release();
    }

    hero.dataset.openingBoot = "";
    addEventListener("scroll", release, { passive: true, once: true });
    document.addEventListener("focusin", release, { once: true });
    document.addEventListener("keydown", escape);
    setTimeout(release, 950);
  } catch {}
})();`;

export function OpeningBoot({ lang }: { lang: Language }) {
  return (
    <>
      <script
        id="portfolio-opening-boot"
        dangerouslySetInnerHTML={{ __html: primeOpening }}
      />
      <div className={styles.boot} aria-hidden="true" data-opening-placeholder>
        <span className={styles.eyebrow}>{openingCopy[lang].label}</span>
      </div>
    </>
  );
}
