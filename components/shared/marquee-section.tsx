import { TECH_BADGE } from "@/constants/config";
import type { Translator } from "@/lib/i18n";

function MarqueeList({ hidden = false }: { hidden?: boolean }) {
  return (
    <ul
      aria-hidden={hidden || undefined}
      className="flex shrink-0 items-center gap-8 pr-8"
    >
      {TECH_BADGE.map((badge) => (
        <li
          key={badge.name}
          className="flex items-center gap-8 font-serif text-lg italic text-muted-foreground"
        >
          {badge.name}
          <span aria-hidden="true" className="size-1.5 rounded-full bg-clay" />
        </li>
      ))}
    </ul>
  );
}

export function MarqueeSection({ t }: { t: Translator }) {
  return (
    <section
      aria-label={t("marquee.label")}
      className="marquee border-y border-border/60 py-5"
    >
      <div className="marquee-track">
        <MarqueeList />
        <MarqueeList hidden />
      </div>
    </section>
  );
}
