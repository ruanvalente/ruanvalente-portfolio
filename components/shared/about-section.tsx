import { BookOpen, Briefcase, MapPin } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SectionHeader, SectionTitle } from "./section-header";
import type { Translator } from "@/lib/i18n";
import type { ProfileCopy } from "@/lib/profile-content";

export function AboutSection({
  t,
  copy,
}: {
  t: Translator;
  copy: ProfileCopy;
}) {
  const facts = [
    { icon: MapPin, label: copy.location },
    { icon: Briefcase, label: copy.position },
    { icon: BookOpen, label: copy.education },
  ];

  return (
    <section
      id="about"
      className="section scroll-mt-16 bg-surface-container py-20 lg:py-24"
    >
      <div className="wrap">
        <SectionHeader
          eyebrow={t("about.eyebrow")}
          title={
            <SectionTitle sans={copy.aboutTitle} serif={copy.aboutEmphasis} />
          }
          align="left"
        />

        <Card className="border border-border/80 bg-card shadow-xs">
          <CardHeader>
            <CardTitle className="text-headline-sm text-primary">
              {copy.aboutHeading}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-body-md text-muted-foreground">
              {copy.aboutFirst}
            </p>
            <p className="mt-space-sm text-body-md text-muted-foreground md:mt-space-md">
              {copy.aboutSecond}
            </p>
            <p className="mt-space-sm text-body-md text-muted-foreground md:mt-space-md">
              {copy.aboutThird}
            </p>
            <ul className="mt-space-sm space-y-space-sm border-t border-border/60 pt-space-sm md:mt-space-lg md:pt-space-lg">
              {facts.map(({ icon: Icon, label }) => (
                <li
                  key={label}
                  className="flex items-start gap-space-sm text-body-sm text-muted-foreground"
                >
                  <Icon
                    size={18}
                    className="mt-0.5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
