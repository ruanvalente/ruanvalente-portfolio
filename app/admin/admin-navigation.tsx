import type { MouseEventHandler } from "react";
import {
  BriefcaseBusiness,
  ChevronRight,
  CodeXml,
  FileText,
  GitPullRequest,
  Globe,
  ImageIcon,
  Layers,
} from "lucide-react";
import Link from "next/link";

import {
  ADMIN_EXPERIENCES_PATH,
  ADMIN_PUBLICATIONS_PATH,
} from "@/lib/admin/config";
import { cn } from "@/lib/utils";

const navLink =
  "flex min-h-11 items-center gap-2 rounded-lg px-2 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const activeLink = "bg-primary/12 text-primary";
export type AdminSection = "experiences" | "publications";

const upcomingContent = [
  { label: "Perfil e foto", Icon: ImageIcon },
  { label: "Projetos", Icon: Layers },
  { label: "Tecnologias", Icon: CodeXml },
  { label: "Textos e contato", Icon: FileText },
  { label: "SEO e currículos", Icon: Globe },
];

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
          <li>
            <Link
              aria-current={section === "experiences" ? "page" : undefined}
              href={ADMIN_EXPERIENCES_PATH}
              onClick={section === "experiences" ? onSelectCurrent : undefined}
              className={cn(navLink, section === "experiences" && activeLink)}
            >
              <BriefcaseBusiness
                aria-hidden="true"
                className="size-[16px] shrink-0"
              />
              <span className="min-w-0 wrap-anywhere">Experiências</span>
              {section === "experiences" ? (
                <ChevronRight
                  aria-hidden="true"
                  className="ml-auto size-4 shrink-0"
                />
              ) : null}
            </Link>
          </li>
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
        <ul>
          <li>
            <Link
              href={ADMIN_PUBLICATIONS_PATH}
              prefetch={false}
              aria-current={section === "publications" ? "page" : undefined}
              onClick={section === "publications" ? onSelectCurrent : undefined}
              className={cn(navLink, section === "publications" && activeLink)}
            >
              <GitPullRequest
                aria-hidden="true"
                className="size-[16px] shrink-0"
              />
              <span className="min-w-0 wrap-anywhere">Publicações</span>
              {section === "publications" ? (
                <ChevronRight
                  aria-hidden="true"
                  className="ml-auto size-4 shrink-0"
                />
              ) : null}
            </Link>
          </li>
        </ul>
      </div>
    </nav>
  );
}
