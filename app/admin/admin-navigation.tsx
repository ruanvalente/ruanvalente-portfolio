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

import { ADMIN_EXPERIENCES_PATH } from "@/lib/admin/config";

const upcomingContent = [
  { label: "Perfil e foto", Icon: ImageIcon },
  { label: "Projetos", Icon: Layers },
  { label: "Tecnologias", Icon: CodeXml },
  { label: "Textos e contato", Icon: FileText },
  { label: "SEO e currículos", Icon: Globe },
];

export function AdminNavigation({
  onSelectCurrent,
}: {
  onSelectCurrent?: MouseEventHandler<HTMLAnchorElement>;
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
              aria-current="page"
              href={ADMIN_EXPERIENCES_PATH}
              onClick={onSelectCurrent}
              className="flex min-h-11 items-center gap-[8px] rounded-lg bg-primary/12 px-[8px] py-2 text-sm font-semibold text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <BriefcaseBusiness
                aria-hidden="true"
                className="size-[16px] shrink-0"
              />
              <span className="min-w-0 wrap-anywhere">Experiências</span>
              <ChevronRight
                aria-hidden="true"
                className="ml-auto size-[16px] shrink-0"
              />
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
          <li className="flex min-h-10 items-center gap-2 px-2 py-1 text-sm text-muted-foreground">
            <GitPullRequest
              aria-hidden="true"
              className="size-[16px] shrink-0"
            />
            <span>
              Publicações<span className="sr-only"> (em breve)</span>
            </span>
          </li>
        </ul>
      </div>
    </nav>
  );
}
