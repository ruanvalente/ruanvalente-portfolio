import { Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const CONTRIBUTION_MARKERS = [
  "Key contributions:",
  "Principais contribuições:",
];

function parseDescription(description: string) {
  let markerIndex = -1;
  let markerLength = 0;

  for (const marker of CONTRIBUTION_MARKERS) {
    const index = description.indexOf(marker);
    if (index !== -1 && (markerIndex === -1 || index < markerIndex)) {
      markerIndex = index;
      markerLength = marker.length;
    }
  }

  if (markerIndex === -1) {
    return { summary: description.trim(), responsibilities: [] as string[] };
  }

  const summary = description.slice(0, markerIndex).trim();
  const responsibilities = description
    .slice(markerIndex + markerLength)
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("-"))
    .map((line) => line.replace(/^-\s*/, "").trim())
    .filter(Boolean);

  return { summary, responsibilities };
}

interface ExperienceCardProps {
  title: string;
  company: string;
  period: string;
  previousRole?: { title: string; period: string };
  description: string;
  technologies: string[];
  isCurrent?: boolean;
  currentLabel?: string;
  detailsLabel?: string;
}

export function ExperienceCard({
  title,
  company,
  period,
  previousRole,
  description,
  technologies,
  isCurrent = false,
  currentLabel,
  detailsLabel,
}: ExperienceCardProps) {
  const { summary, responsibilities } = parseDescription(description);
  const shownResponsibilities = responsibilities.slice(0, 4);
  const shownTechnologies = technologies.slice(0, 8);

  return (
    <Card className="@container min-w-0 rounded-xl border border-border/80 bg-card shadow-none">
      <CardHeader className="@max-[12rem]:px-[12px]">
        <div className="flex items-start justify-between gap-space-md @max-[12rem]:flex-wrap @max-[12rem]:gap-2">
          <div className="min-w-0 wrap-anywhere">
            <CardTitle className="text-headline-sm text-foreground">
              {title}
            </CardTitle>
            <p className="mt-space-xs text-label-md text-primary">{company}</p>
          </div>
          {isCurrent && currentLabel && (
            <span className="inline-flex max-w-full shrink-0 items-center rounded-full wrap-anywhere border border-primary/20 bg-primary/10 px-space-sm py-space-xs text-label-sm text-primary">
              {currentLabel}
            </span>
          )}
        </div>
        <p className="text-label-sm text-muted-foreground tabular-nums">
          {period}
        </p>
        {previousRole && (
          <dl className="border-t border-border/60 pt-space-sm">
            <dt className="text-label-md font-medium text-foreground">
              {previousRole.title}
            </dt>
            <dd className="text-label-sm text-muted-foreground">
              {previousRole.period}
            </dd>
          </dl>
        )}
      </CardHeader>

      <CardContent className="wrap-anywhere @max-[12rem]:px-[12px]">
        {summary && (
          <p className="whitespace-pre-line text-body-sm text-muted-foreground">
            {summary}
          </p>
        )}

        {responsibilities.length > 0 || shownTechnologies.length > 0 ? (
          <details className="mt-space-md">
            <summary className="cursor-pointer text-label-md font-medium text-primary">
              {detailsLabel}
            </summary>
            <div className="mt-space-sm">
              {responsibilities.length > 0 && (
                <ul className="space-y-space-sm">
                  {shownResponsibilities.map((item) => (
                    <li
                      key={item}
                      className="flex gap-space-sm text-body-sm text-muted-foreground"
                    >
                      <Check
                        size={16}
                        aria-hidden="true"
                        className="mt-0.5 shrink-0 text-primary"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}

              {shownTechnologies.length > 0 && (
                <ul className="mt-space-lg flex flex-wrap gap-space-xs">
                  {shownTechnologies.map((technologie) => (
                    <li key={technologie} className="min-w-0 max-w-full">
                      <Badge
                        variant="outline"
                        className="max-w-full rounded-full border-border/80 text-on-surface-variant wrap-anywhere"
                      >
                        {technologie}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </details>
        ) : null}
      </CardContent>
    </Card>
  );
}
