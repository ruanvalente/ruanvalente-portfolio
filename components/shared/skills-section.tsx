import {
  Boxes,
  BrainCircuit,
  Layout,
  Palette,
  Sparkles,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { SKILL_CATEGORIES, TECH_BADGE } from "@/constants/config";
import { TechBadge } from "./techbadge";
import { SkillCard } from "./skill-card";
import { SectionHeader } from "./section-header";
import type { Translator } from "@/lib/i18n";

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  "skills.frontend": Layout,
  "skills.frameworks": Boxes,
  "skills.ai": BrainCircuit,
  "skills.design": Palette,
  "skills.tools": Wrench,
  "skills.other": Sparkles,
};

export function SkillsSection({ t }: { t: Translator }) {
  return (
    <section
      id="skills"
      data-screen="free"
      className="section scroll-mt-16 py-20 lg:py-24"
    >
      <div className="wrap flex flex-col">
        <SectionHeader
          eyebrow={t("skills.eyebrow")}
          title={t("skills.title")}
          align="left"
          className="mb-space-lg"
        />

        <div
          data-ui="skills-matrix"
          className="grid grid-cols-1 gap-space-md sm:grid-cols-2 lg:grid-cols-3"
        >
          {SKILL_CATEGORIES.map(({ key, items }) => (
            <SkillCard
              key={key}
              title={t(key)}
              icon={CATEGORY_ICONS[key]}
              skills={items}
            />
          ))}
        </div>

        <div className="mt-space-md">
          <h3 className="mb-space-md font-serif text-xl italic text-foreground">
            {t("skills.stack")}
          </h3>
          <div className="flex flex-wrap gap-space-sm md:gap-space-md">
            {TECH_BADGE.map((badge) => (
              <TechBadge key={badge.name} name={badge.name} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
