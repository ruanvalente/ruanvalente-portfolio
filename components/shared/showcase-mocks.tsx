import type React from "react";
import { Check, Circle, Play, Search, Star, Upload } from "lucide-react";

import type { ShowcaseTemplate } from "@/lib/project-catalog";
import { useLanguage } from "@/context/language-context";
import { cn } from "@/lib/utils";

function Phone({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="w-28 shrink-0 rounded-[1.5rem] border border-[#101010]/10 bg-[#f4f1ec] p-2 text-[#101010] sm:w-32">
      <div className="mx-auto h-1 w-8 rounded-full bg-[#101010]/20" />
      <p className="mt-2 text-center text-[11px] font-semibold leading-tight">
        {label}
      </p>
      <div className="mt-2">{children}</div>
    </div>
  );
}

function MeuRitmoMock() {
  const { t } = useLanguage();

  return (
    <div className="w-full max-w-64 rounded-2xl border border-border/80 bg-[#f4f1ec] p-4 text-[#2e211b]">
      <p className="text-xs font-semibold text-[#803c22]">
        {t("showcase.mock.meuRitmo.reading")} · PT-BR
      </p>
      <p lang="pt-BR" className="mt-3 font-serif text-sm leading-relaxed">
        A chuva caiu de{" "}
        <mark className="rounded-sm bg-[#f1cb99] px-0.5 text-[#422213]">
          mansinho
        </mark>{" "}
        sobre a cidade. Pela janela, Lia viu as gotas dançarem.
      </p>
      <div className="mt-4 flex items-center gap-3 border-t border-[#2e211b]/15 pt-3">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#803c22] text-white">
          <Play size={12} fill="currentColor" />
        </span>
        <span className="h-1.5 min-w-0 flex-1 rounded-full bg-[#2e211b]/15">
          <span className="block h-full w-1/3 rounded-full bg-[#803c22]" />
        </span>
        <span className="text-[10px] font-medium">1×</span>
      </div>
    </div>
  );
}

function VeroprecoMock() {
  const { t } = useLanguage();
  const conditions = [
    t("showcase.mock.used"),
    t("showcase.mock.new"),
    t("showcase.mock.used"),
    t("showcase.mock.new"),
  ];

  return (
    <div className="w-full max-w-md">
      <div className="flex items-center gap-2 rounded-full border border-border/80 bg-background px-3 py-2">
        <Search
          size={14}
          aria-hidden="true"
          className="shrink-0 text-muted-foreground"
        />
        <span className="truncate text-xs text-muted-foreground">
          {t("showcase.mock.search")}
        </span>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-2">
        {conditions.map((condition, index) => (
          <div
            key={index}
            className="rounded-md border border-border/80 bg-card p-2"
          >
            <div
              className={cn(
                "h-8 rounded-sm",
                index % 2 === 0 ? "bg-clay/40" : "bg-muted"
              )}
            />
            <div className="mt-2 h-1.5 w-3/4 rounded-full bg-muted" />
            <div className="mt-2 flex flex-wrap items-center gap-1">
              <span className="whitespace-nowrap text-[10px] font-semibold text-foreground">
                R$ --
              </span>
              <span className="rounded-full border border-border/80 px-1.5 py-px text-[9px] text-muted-foreground">
                {condition}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function NinhoMock() {
  const { t } = useLanguage();
  const pairIcons = [Circle, Star, Circle, Star];

  return (
    <div className="flex items-start justify-center gap-3 sm:gap-4">
      <Phone label={t("showcase.mock.ninho.routines")}>
        <ul className="space-y-2 px-0.5 pb-1">
          {[0, 1, 2].map((row) => (
            <li key={row} className="flex items-center gap-1.5">
              <span className="flex size-3.5 shrink-0 items-center justify-center rounded-full bg-[#9c6b4a] text-white">
                <Check size={9} strokeWidth={3} aria-hidden="true" />
              </span>
              <span className="h-1.5 flex-1 rounded-full bg-[#101010]/15" />
            </li>
          ))}
        </ul>
      </Phone>
      <Phone label={t("showcase.mock.ninho.pairs")}>
        <div className="grid grid-cols-2 gap-1.5 px-0.5 pb-1">
          {pairIcons.map((Icon, index) => (
            <span
              key={index}
              className="flex h-9 items-center justify-center rounded-md border border-[#101010]/10 bg-white"
            >
              <Icon
                size={16}
                aria-hidden="true"
                className="text-clay"
                fill="currentColor"
              />
            </span>
          ))}
        </div>
      </Phone>
    </div>
  );
}

const GLUCOSE_POINTS: [number, number][] = [
  [4, 36],
  [24, 28],
  [44, 32],
  [64, 18],
  [84, 24],
  [98, 12],
];

function DiabemMock() {
  const { t } = useLanguage();
  const timeline = [
    t("showcase.mock.diabem.meal"),
    t("showcase.mock.diabem.medication"),
    t("showcase.mock.diabem.glucose"),
  ];

  return (
    <div className="flex items-start justify-center gap-3 sm:gap-4">
      <Phone label={t("showcase.mock.diabem.glucose")}>
        <div className="px-0.5 pb-1">
          <p className="text-[10px] text-[#101010]/60">mg/dL</p>
          <svg viewBox="0 0 100 48" className="mt-1 h-12 w-full">
            <polyline
              points={GLUCOSE_POINTS.map(([x, y]) => `${x},${y}`).join(" ")}
              fill="none"
              stroke="#9c6b4a"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {GLUCOSE_POINTS.map(([x, y]) => (
              <circle key={x} cx={x} cy={y} r="2.5" fill="#9c6b4a" />
            ))}
          </svg>
        </div>
      </Phone>
      <Phone label={t("showcase.mock.today")}>
        <ul className="space-y-2 px-0.5 pb-1">
          {timeline.map((entry) => (
            <li key={entry} className="flex items-center gap-1.5">
              <span className="size-2 shrink-0 rounded-full bg-[#9c6b4a]" />
              <span className="rounded-full bg-[#101010]/10 px-2 py-0.5 text-[10px] font-medium">
                {entry}
              </span>
            </li>
          ))}
        </ul>
      </Phone>
    </div>
  );
}

function DiabemAppMock() {
  const { t } = useLanguage();
  const timeline = [
    t("showcase.mock.diabem.glucose"),
    t("showcase.mock.diabem.meal"),
    t("showcase.mock.diabem.medication"),
    t("showcase.mock.diabemapp.note"),
  ];

  return (
    <div className="flex items-start justify-center gap-3 sm:gap-4">
      <Phone label={t("showcase.mock.diabemapp.timeline")}>
        <ul className="space-y-2 px-0.5 pb-1">
          {timeline.map((entry) => (
            <li key={entry} className="flex items-center gap-1.5">
              <span className="size-2 shrink-0 rounded-full bg-[#9c6b4a]" />
              <span className="text-[9px] font-medium">{entry}</span>
            </li>
          ))}
        </ul>
      </Phone>
      <Phone label={t("showcase.mock.diabem.glucose")}>
        <div className="px-0.5 pb-1">
          <p className="text-[10px] text-[#101010]/60">mg/dL</p>
          <svg viewBox="0 0 100 48" className="mt-1 h-12 w-full">
            <polyline
              points={GLUCOSE_POINTS.map(([x, y]) => `${x},${y}`).join(" ")}
              fill="none"
              stroke="#9c6b4a"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {GLUCOSE_POINTS.map(([x, y]) => (
              <circle key={x} cx={x} cy={y} r="2.5" fill="#9c6b4a" />
            ))}
          </svg>
        </div>
      </Phone>
    </div>
  );
}

const COMPRESSOR_BARS: { format: string; width: number }[] = [
  { format: "JPEG", width: 80 },
  { format: "PNG", width: 60 },
  { format: "WebP", width: 45 },
];

function CompressorMock() {
  const { t } = useLanguage();
  return (
    <div className="w-full max-w-md">
      <div className="flex items-center gap-4">
        <div
          className="relative size-24 shrink-0 rounded-full"
          style={{
            background: "conic-gradient(#9c6b4a 0 65%, #2b2b2b 65% 100%)",
          }}
        >
          <div className="absolute inset-3 rounded-full bg-card" />
        </div>
        <ul className="min-w-0 flex-1 space-y-2">
          {COMPRESSOR_BARS.map(({ format, width }) => (
            <li key={format} className="flex items-center gap-2">
              <span className="w-10 shrink-0 text-[10px] font-medium text-muted-foreground">
                {format}
              </span>
              <span
                className="h-2 rounded-full bg-clay/70"
                style={{ width: `${width}%` }}
              />
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-4 flex flex-col items-center gap-1 rounded-md border border-dashed border-border px-3 py-4 text-center">
        <Upload size={16} aria-hidden="true" className="text-primary" />
        <p className="text-xs text-muted-foreground">
          {t("showcase.mock.compressor.drop")}
        </p>
        <p className="text-[10px] text-muted-foreground">
          {t("showcase.mock.compressor.formats")}
        </p>
      </div>
    </div>
  );
}

export function ShowcaseMock({ mock }: { mock: ShowcaseTemplate }) {
  if (mock === "meu-ritmo") return <MeuRitmoMock />;
  if (mock === "veropreco") return <VeroprecoMock />;
  if (mock === "ninho") return <NinhoMock />;
  if (mock === "diabem") return <DiabemMock />;
  if (mock === "diabem-app") return <DiabemAppMock />;
  return <CompressorMock />;
}
