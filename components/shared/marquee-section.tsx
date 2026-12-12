import { TECH_BADGE } from "@/constants/config";
import type { Translator } from "@/lib/i18n";

export function MarqueeSection({ t }: { t: Translator }) {
  return (
    <section
      aria-label={t("marquee.label")}
      className="border-y border-border/60 py-5"
    >
      <div className="wrap">
        <ul className="flex flex-wrap items-center justify-center gap-x-5 gap-y-3 sm:gap-x-8">
          {TECH_BADGE.map(({ name }) => (
            <li
              key={name}
              className="flex min-w-0 items-center gap-3 font-serif text-lg italic text-muted-foreground sm:gap-4"
            >
              <span
                aria-hidden="true"
                className="size-1.5 shrink-0 rounded-full bg-clay"
              />
              {name}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
