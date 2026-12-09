import { Badge } from "@/components/ui/badge";

export function SkillCard({
  title,
  description,
  skills,
}: {
  title: string;
  description: string;
  skills: string[];
}) {
  return (
    <article className="rounded-[18px] border border-border/80 bg-card p-5">
      <h3 className="text-[0.98rem] font-bold text-foreground">{title}</h3>
      <p className="mt-space-xs text-body-sm text-muted-foreground">
        {description}
      </p>
      <ul className="mt-space-md flex flex-wrap gap-space-xs">
        {skills.map((skill) => (
          <li key={skill}>
            <Badge
              variant="outline"
              className="rounded-full border-border/80 px-3 py-1.5 text-xs font-semibold text-muted-foreground"
            >
              {skill}
            </Badge>
          </li>
        ))}
      </ul>
    </article>
  );
}
