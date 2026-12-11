import { BookOpen, Briefcase, MapPin } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SectionHeader, SectionTitle } from "./section-header";
import type { Translator } from "@/lib/i18n";

export function AboutSection({ t }: { t: Translator }) {
  const facts = [
    { icon: MapPin, label: t("about.company.location") },
    { icon: Briefcase, label: t("about.company.position") },
    { icon: BookOpen, label: t("about.education.title") },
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
            <SectionTitle
              sans={t("about.titleSans")}
              serif={t("about.titleSerif")}
            />
          }
          align="left"
        />

        <Card className="border border-border/80 bg-card shadow-xs">
          <CardHeader>
            <CardTitle className="text-headline-sm text-primary">
              {t("about.whoiam.title")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-body-md text-muted-foreground">
              {t("about.whoiam.p1")}
            </p>
            <p className="mt-space-sm text-body-md text-muted-foreground md:mt-space-md">
              {t("about.whoiam.p2")}
            </p>
            <p className="mt-space-sm text-body-md text-muted-foreground md:mt-space-md">
              {t("about.whoiam.p3")}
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
