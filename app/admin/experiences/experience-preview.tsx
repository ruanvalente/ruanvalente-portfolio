import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { DraftSnapshot } from "@/lib/admin/draft/contract";
import { experiencePreviewHref } from "@/lib/admin/draft/preview";
import type { ResolvedTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";
import type { Language } from "@/types";

import { EditorialActions } from "../editorial/editorial-actions";
import { EditorialStatusBadge } from "../editorial/editorial-status-badge";

const desktopWidth = 1024;

function PreviewFrame({ src, desktop }: { src: string; desktop: boolean }) {
  const viewport = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      if (width > 0) setScale(Math.min(1, width / desktopWidth));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={viewport}
      className={cn(
        "mx-auto w-full overflow-hidden rounded-lg border border-border bg-background",
        !desktop && "max-w-[390px]"
      )}
      style={{ "--preview-scale": scale } as CSSProperties}
    >
      <iframe
        title="Prévia privada de experiências"
        src={src}
        sandbox="allow-same-origin"
        referrerPolicy="no-referrer"
        className={cn(
          "block h-[52dvh] min-h-[380px] w-full focus-visible:outline-offset-[-2px]",
          desktop &&
            "xl:h-[calc(34rem/var(--preview-scale))] xl:w-[1024px] xl:[zoom:var(--preview-scale)]"
        )}
      />
    </div>
  );
}

const options = {
  language: [
    { value: "pt-BR", label: "PT-BR" },
    { value: "en", label: "EN" },
  ],
  theme: [
    { value: "light", label: "Claro" },
    { value: "dark", label: "Escuro" },
  ],
  size: [
    { value: "desktop", label: "Desktop" },
    { value: "mobile", label: "Mobile" },
  ],
} as const;

function PreviewOptions<T extends string>({
  label,
  choices,
  active,
  onChange,
  className,
}: {
  label: string;
  choices: readonly { value: T; label: string }[];
  active: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "flex min-w-0 flex-wrap gap-1 rounded-lg bg-surface p-1",
        className
      )}
    >
      {choices.map(({ value, label }) => (
        <Button
          key={value}
          type="button"
          variant={active === value ? "secondary" : "ghost"}
          size="sm"
          className="h-auto min-h-11 whitespace-normal wrap-anywhere"
          aria-pressed={active === value}
          onClick={() => onChange(value)}
        >
          {label}
        </Button>
      ))}
    </div>
  );
}

function PreviewVersion({
  snapshot,
  unsaved,
}: {
  snapshot: DraftSnapshot;
  unsaved: boolean;
}) {
  return (
    <div className="space-y-1 text-sm text-muted-foreground wrap-anywhere">
      <p>
        {snapshot.persisted
          ? `Revisão salva · ${snapshot.revision?.slice(0, 8)}`
          : `Versão publicada · ${snapshot.baseSha.slice(0, 7)}`}
      </p>
      {unsaved ? (
        <p role="status">
          Alterações não salvas não aparecem aqui. Volte à edição para
          salvá-las.
        </p>
      ) : null}
    </div>
  );
}

export function ExperiencePreview({
  snapshot,
  unsaved,
  onBack,
}: {
  snapshot: DraftSnapshot;
  unsaved: boolean;
  onBack: () => void;
}) {
  const [language, setLanguage] = useState<Language>("pt-BR");
  const [theme, setTheme] = useState<ResolvedTheme>("light");
  const [size, setSize] = useState<"desktop" | "mobile">("desktop");

  return (
    <section aria-labelledby="experience-preview-title" className="min-w-0">
      <Card className="min-w-0 rounded-xl">
        <CardContent className="space-y-4 p-[12px] sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 space-y-1">
              <h2
                id="experience-preview-title"
                tabIndex={-1}
                className="text-xl font-semibold wrap-anywhere"
              >
                Prévia
              </h2>
              <p className="text-sm text-muted-foreground wrap-anywhere">
                Como esta revisão aparece no portfólio. Acesso só do
                proprietário.
              </p>
            </div>
            <EditorialStatusBadge status="private" />
          </div>
          <PreviewVersion snapshot={snapshot} unsaved={unsaved} />
          <div className="flex flex-wrap gap-2">
            <PreviewOptions
              label="Idioma da prévia"
              choices={options.language}
              active={language}
              onChange={setLanguage}
            />
            <PreviewOptions
              label="Largura da prévia"
              choices={options.size}
              active={size}
              onChange={setSize}
              className="hidden xl:flex"
            />
            <PreviewOptions
              label="Tema da prévia"
              choices={options.theme}
              active={theme}
              onChange={setTheme}
            />
          </div>
          <PreviewFrame
            src={experiencePreviewHref(snapshot, language, theme)}
            desktop={size === "desktop"}
          />
          <Button
            variant="outline"
            type="button"
            onClick={onBack}
            className="hidden h-auto min-h-11 whitespace-normal wrap-anywhere py-2 lg:inline-flex"
          >
            <ArrowLeft aria-hidden="true" />
            Voltar à edição
          </Button>
          <EditorialActions
            advance="review"
            notice="A revisão da publicação será habilitada na próxima etapa."
          />
        </CardContent>
      </Card>
    </section>
  );
}
