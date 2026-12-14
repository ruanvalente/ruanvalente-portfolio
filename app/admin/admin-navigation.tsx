import type { MouseEventHandler } from "react";
import {
  BriefcaseBusiness,
  ChevronRight,
  CircleHelp,
  CodeXml,
  FileText,
  GitPullRequest,
  Globe,
  ImageIcon,
  Layers,
} from "lucide-react";
import Link from "next/link";

import {
  ADMIN_COPY_PATH,
  ADMIN_EXPERIENCES_PATH,
  ADMIN_HELP_PATH,
  ADMIN_PROFILE_PATH,
  ADMIN_PROJECTS_PATH,
  ADMIN_PUBLICATIONS_PATH,
  ADMIN_TECHNOLOGIES_PATH,
  ADMIN_SEO_PATH,
} from "@/lib/admin/config";
import { cn } from "@/lib/utils";

const navLink =
  "flex min-h-11 items-center gap-2 rounded-lg px-2 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const activeLink = "bg-primary/12 text-primary";

const upcomingContent = [{ label: "Currículos", Icon: Globe }];

const implemented = [
  {
    section: "experiences",
    label: "Experiências",
    Icon: BriefcaseBusiness,
    href: ADMIN_EXPERIENCES_PATH,
  },
  {
    section: "profile",
    label: "Perfil e foto",
    Icon: ImageIcon,
    href: ADMIN_PROFILE_PATH,
  },
  {
    section: "technologies",
    label: "Tecnologias",
    Icon: CodeXml,
    href: ADMIN_TECHNOLOGIES_PATH,
  },
  {
    section: "copy",
    label: "Textos e contato",
    Icon: FileText,
    href: ADMIN_COPY_PATH,
  },
  {
    section: "projects",
    label: "Projetos",
    Icon: Layers,
    href: ADMIN_PROJECTS_PATH,
  },
  { section: "seo", label: "SEO", Icon: Globe, href: ADMIN_SEO_PATH },
] as const;

const editorialFlow = [
  {
    section: "publications",
    label: "Publicações",
    Icon: GitPullRequest,
    href: ADMIN_PUBLICATIONS_PATH,
  },
  { section: "help", label: "Ajuda", Icon: CircleHelp, href: ADMIN_HELP_PATH },
] as const;

export type AdminSection =
  | (typeof implemented)[number]["section"]
  | (typeof editorialFlow)[number]["section"];

export function AdminNavigation({
  onSelectCurrent,
  section = "experiences",
}: {
  onSelectCurrent?: MouseEventHandler<HTMLAnchorElement>;
  section?: AdminSection;
}) {
  return (
    <nav aria-label="Navegação do painel" className="space-y-5">
      <div className="space-y-2">
        <p className="px-2 text-xs font-semibold tracking-widest text-muted-foreground uppercase">
          Conteúdo
        </p>
        <ul className="space-y-1">
          {implemented.map(({ section: item, label, Icon, href }) => {
            const active = item === section;
            return (
              <li key={item}>
                <Link
                  aria-current={active ? "page" : undefined}
                  href={href}
                  onClick={active ? onSelectCurrent : undefined}
                  className={cn(navLink, active && activeLink)}
                >
                  <Icon aria-hidden="true" className="size-4 shrink-0" />
                  <span className="min-w-0 wrap-anywhere">{label}</span>
                  {active ? (
                    <ChevronRight
                      aria-hidden="true"
                      className="ml-auto size-4 shrink-0"
                    />
                  ) : null}
                </Link>
              </li>
            );
          })}
          {upcomingContent.map(({ label, Icon }) => (
            <li
              className="flex min-h-10 items-center gap-2 px-2 py-1 text-sm text-muted-foreground"
              key={label}
            >
              <Icon aria-hidden="true" className="size-[16px] shrink-0" />
              <span>
                {label}
                <span className="sr-only"> (em breve)</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div className="space-y-2">
        <p className="px-2 text-xs font-semibold tracking-widest text-muted-foreground uppercase">
          Fluxo
        </p>
        <ul className="space-y-1">
          {editorialFlow.map(({ section: item, label, Icon, href }) => {
            const active = item === section;
            return (
              <li key={item}>
                <Link
                  href={href}
                  prefetch={false}
                  aria-current={active ? "page" : undefined}
                  onClick={active ? onSelectCurrent : undefined}
                  className={cn(navLink, active && activeLink)}
                >
                  <Icon aria-hidden="true" className="size-4 shrink-0" />
                  <span className="min-w-0 wrap-anywhere">{label}</span>
                  {active ? (
                    <ChevronRight
                      aria-hidden="true"
                      className="ml-auto size-4 shrink-0"
                    />
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
