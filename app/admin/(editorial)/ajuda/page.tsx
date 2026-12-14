import Image from "next/image";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { requireAdminOwner } from "@/lib/admin/access";
import {
  ADMIN_EXPERIENCES_PATH,
  ADMIN_HELP_PATH,
  ADMIN_PUBLICATIONS_PATH,
} from "@/lib/admin/config";

import { EditorialShell } from "../../editorial/editorial-shell";
import { guideSteps } from "../../help/guide-steps";
import screenshots from "../../help/screenshots.json";

const heading = "text-xl font-semibold tracking-tight sm:text-2xl";

function GuideStep({
  step,
  index,
}: {
  step: (typeof guideSteps)[number];
  index: number;
}) {
  const { width, height } = screenshots[step.id];
  const titleId = `${step.id}-titulo`;

  return (
    <section
      id={step.id}
      aria-labelledby={titleId}
      tabIndex={-1}
      className="scroll-mt-6 rounded-xl focus:outline-2 focus:outline-offset-4 focus:outline-ring"
    >
      <Card>
        <CardContent className="space-y-4 px-4 sm:px-6">
          <h2 id={titleId} className={heading}>
            {index + 1}. {step.title}
          </h2>
          <ol className="list-decimal space-y-2 pl-6 marker:font-semibold">
            {step.instructions.map((instruction) => (
              <li key={instruction}>{instruction}</li>
            ))}
          </ol>
          <figure className="space-y-2">
            <Image
              src={`${ADMIN_HELP_PATH}/imagens/${step.id}`}
              width={width}
              height={height}
              alt={step.alt}
              unoptimized
              loading="lazy"
              className="h-auto max-w-full rounded-lg border border-border"
            />
            <figcaption className="text-sm text-muted-foreground">
              {step.caption}
            </figcaption>
          </figure>
          <p>
            <strong>Próximo passo:</strong> {step.next}
          </p>
          <a
            href="#sumario"
            className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            Voltar ao sumário
          </a>
        </CardContent>
      </Card>
    </section>
  );
}

function BlockedActions() {
  return (
    <section
      id="bloqueios"
      aria-labelledby="bloqueios-titulo"
      tabIndex={-1}
      className="rounded-xl focus:outline-2 focus:outline-offset-4 focus:outline-ring"
    >
      <h2 id="bloqueios-titulo" className={heading}>
        Se uma etapa bloquear
      </h2>
      <dl className="mt-4 space-y-3">
        <div>
          <dt className="font-semibold">Tradução pendente</dt>
          <dd>
            Complete o idioma indicado e salve outra vez antes de criar o PR.
          </dd>
        </div>
        <div>
          <dt className="font-semibold">Conflito no rascunho</dt>
          <dd>
            Preserve o texto que digitou, use Carregar versão salva e reaplique
            só as mudanças que ainda quer manter.
          </dd>
        </div>
        <div>
          <dt className="font-semibold">A revisão do Codex não iniciou</dt>
          <dd>
            Depois de marcar Ready for review, confira a conversa do PR. Se não
            houver pedido ativo nem revisão válida para o commit atual e o
            painel mostrar um comentário de revisão, copie o texto completo,
            incluindo a linha <code>Commit:</code>, e publique no PR com a conta
            conectada ao Codex. Volte ao painel e use Atualizar status.
          </dd>
        </div>
        <div>
          <dt className="font-semibold">Revisão solicitada ou em andamento</dt>
          <dd>
            Se aparecer Revisão do Codex solicitada ou Codex em revisão, aguarde
            e use Atualizar status. Não envie outro pedido para o mesmo commit.
          </dd>
        </div>
        <div>
          <dt className="font-semibold">
            CI falhou ou Codex apontou pendências
          </dt>
          <dd>
            Não faça merge. Confira os checks e a revisão no GitHub e valide
            novamente no commit corrigido.
          </dd>
        </div>
        <div>
          <dt className="font-semibold">Deploy pendente ou com falha</dt>
          <dd>
            Acompanhe Publicações e use Atualizar status. Enquanto não estiver
            confirmado, não considere a mudança publicada.
          </dd>
        </div>
        <div>
          <dt className="font-semibold">Criação de PR indisponível</dt>
          <dd>
            Mantenha o rascunho salvo. A criação de PR depende da configuração
            de publicação; salvar não ativa nem contorna essa etapa.
          </dd>
        </div>
      </dl>
    </section>
  );
}

export default async function HelpPage() {
  await requireAdminOwner();

  return (
    <EditorialShell section="help">
      <div className="mx-auto w-full min-w-0 max-w-4xl space-y-8 p-4 wrap-anywhere sm:p-7">
        <header className="space-y-3">
          <h1 className="text-3xl font-semibold tracking-tight">Ajuda</h1>
          <p className="text-muted-foreground">
            Do rascunho de Experiências até a confirmação do deploy. As capturas
            mostram dados fictícios em tamanhos simulados de tela.
          </p>
          <p>
            Para acessar, use Entrar com GitHub na tela inicial do painel. No
            celular, abra o menu do painel e toque em Ajuda.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              asChild
              variant="outline"
              className="h-auto min-h-11 max-w-full whitespace-normal"
            >
              <Link href={ADMIN_EXPERIENCES_PATH}>Experiências</Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="h-auto min-h-11 max-w-full whitespace-normal"
            >
              <Link href={ADMIN_PUBLICATIONS_PATH} prefetch={false}>
                Publicações
              </Link>
            </Button>
          </div>
        </header>
        <nav
          id="sumario"
          aria-labelledby="sumario-titulo"
          tabIndex={-1}
          className="rounded-xl focus:outline-2 focus:outline-offset-4 focus:outline-ring"
        >
          <h2 id="sumario-titulo" className={heading}>
            Sumário
          </h2>
          <ol className="mt-2 list-decimal pl-6 marker:font-semibold">
            {guideSteps.map(({ id, title }) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  className="inline-flex min-h-11 items-center text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                >
                  {title}
                </a>
              </li>
            ))}
          </ol>
          <a
            href="#bloqueios"
            className="inline-flex min-h-11 items-center text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            Se uma etapa bloquear
          </a>
        </nav>
        {guideSteps.map((step, index) => (
          <GuideStep key={step.id} step={step} index={index} />
        ))}
        <BlockedActions />
      </div>
    </EditorialShell>
  );
}
