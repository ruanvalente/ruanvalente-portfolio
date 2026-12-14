"use client";

import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { COPY_PUBLISH_ENDPOINT } from "@/lib/admin/copy/contract";
import { PROJECT_PUBLISH_ENDPOINT } from "@/lib/admin/projects/contract";
import type { ReviewedVersion } from "@/lib/admin/draft/publication";
import { TECHNOLOGY_PUBLISH_ENDPOINT } from "@/lib/admin/technologies/contract";
import { SEO_PUBLISH_ENDPOINT } from "@/lib/admin/seo/contract";
import { isGitHubNumber } from "@/lib/admin/publish/review-contract";

import {
  resumePublishEndpoint,
  type ResumeLocale,
} from "@/lib/admin/resumes/contract";

function resumeSettings(locale: ResumeLocale) {
  const label = locale === "en" ? "EN" : "PT-BR";
  return {
    endpoint: resumePublishEndpoint(locale),
    noChanges: "Não há um novo currículo para publicar.",
    invalid: "Confira o PDF salvo e selecione um arquivo PDF válido.",
    confirmation: `Conferi o PDF em ${label} e confirmo que ele pode ser publicado no GitHub.`,
    cannotPublish: "Salve e confira o PDF atualizado antes de criar o PR.",
  };
}

const sections = {
  "resume-en": resumeSettings("en"),
  "resume-pt-BR": resumeSettings("pt-BR"),
  copy: {
    endpoint: COPY_PUBLISH_ENDPOINT,
    noChanges: "A revisão salva é igual aos textos publicados.",
    invalid: "Confira os textos e os destinos de contato.",
    confirmation: "Conferi os dois idiomas e os links desta revisão.",
    cannotPublish: "Salve alterações válidas antes de enviar ao GitHub.",
  },
  seo: {
    endpoint: SEO_PUBLISH_ENDPOINT,
    noChanges: "A revisão salva é igual ao SEO publicado.",
    invalid: "Confira os campos e a imagem de cada idioma.",
    confirmation: "Conferi a prévia de SEO em PT-BR e EN.",
    cannotPublish:
      "Complete os campos obrigatórios nos dois idiomas e salve uma revisão atual.",
  },
  profile: {
    endpoint: "/api/admin/publish/profile",
    noChanges: "A revisão salva é igual ao perfil que já está no ar.",
    invalid: "Complete os dois idiomas, inclusive os textos alternativos.",
    confirmation: "Conferi a foto e os dois idiomas desta revisão.",
    cannotPublish:
      "Complete os textos em PT-BR e EN antes de enviar ao GitHub.",
  },
  projects: {
    endpoint: PROJECT_PUBLISH_ENDPOINT,
    noChanges: "A revisão salva é igual aos projetos publicados.",
    invalid:
      "Confira os links, os modelos e os dois idiomas dos projetos visíveis.",
    confirmation:
      "Conferi o catálogo, os destaques e os dois idiomas desta revisão.",
    cannotPublish:
      "Salve alterações válidas e complete os dois idiomas dos projetos visíveis.",
  },
  technologies: {
    endpoint: TECHNOLOGY_PUBLISH_ENDPOINT,
    noChanges: "A revisão salva é igual ao catálogo publicado.",
    invalid: "Confira a revisão e as referências do catálogo.",
    confirmation: "Conferi a faixa e as competências nos dois idiomas.",
    cannotPublish: "Salve alterações no catálogo antes de enviar ao GitHub.",
  },
} as const;

type EditorialSection = keyof typeof sections;
type Settings = (typeof sections)[EditorialSection];

const copy: Record<string, string> = {
  "base-changed": "A versão publicada mudou. Volte ao editor e confira a base.",
  "revision-changed":
    "Existe outra revisão salva. Volte ao editor para conferi-la.",
  unauthorized: "Sua sessão expirou. Entre novamente no painel.",
  unavailable:
    "O GitHub não confirmou o PR. Tente de novo com esta revisão salva.",
};

type Result =
  | { kind: "error"; text: string }
  | { kind: "opened" | "recorded"; number: number };

async function submitEditorial(
  version: ReviewedVersion,
  settings: Settings
): Promise<Result> {
  try {
    const response = await fetch(settings.endpoint, {
      method: "POST",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...version, confirmed: true }),
    });
    const { status, number } = await response.json();
    if (
      response.ok &&
      (status === "opened" || status === "recorded") &&
      isGitHubNumber(number)
    ) {
      return { kind: status, number };
    }
    const messages: Record<string, string> = {
      ...copy,
      "no-changes": settings.noChanges,
      invalid: settings.invalid,
    };
    return {
      kind: "error",
      text: Object.hasOwn(messages, status)
        ? messages[status]
        : copy.unavailable,
    };
  } catch {
    return { kind: "error", text: copy.unavailable };
  }
}

function PublishedPull({
  result,
}: {
  result: Exclude<Result, { kind: "error" }>;
}) {
  const message =
    result.kind === "opened"
      ? "PR criado em rascunho. A revisão e o merge são feitos no GitHub."
      : "Esta revisão já tem um PR fechado no GitHub.";
  return (
    <div role="status" className="space-y-2 text-sm wrap-anywhere">
      <p>{message}</p>
      <a
        className="inline-flex min-h-11 items-center font-medium text-primary underline"
        href={`https://github.com/ruanvalente/ruanvalente-portfolio/pull/${result.number}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        Abrir PR #{result.number} no GitHub (nova aba)
      </a>
    </div>
  );
}

export function EditorialPublish({
  section,
  version,
  enabled,
  valid,
}: {
  section: EditorialSection;
  version: ReviewedVersion;
  enabled: boolean;
  valid: boolean;
}) {
  const settings = sections[section];
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const inFlight = useRef(false);

  if (!enabled)
    return <p className="text-sm">Publicação desativada neste ambiente.</p>;
  if (!valid) return <p className="text-sm">{settings.cannotPublish}</p>;
  if (result && result.kind !== "error")
    return <PublishedPull result={result} />;

  async function publish() {
    if (!confirmed || inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setResult(await submitEditorial(version, settings));
    setBusy(false);
    inFlight.current = false;
  }

  return (
    <div className="space-y-2 text-sm wrap-anywhere">
      <p>
        O PR será público. O site não muda até a revisão, o merge manual e o
        deploy.
      </p>
      <label className="flex min-h-11 cursor-pointer items-start gap-2">
        <input
          type="checkbox"
          className="mt-1 accent-primary"
          checked={confirmed}
          onChange={(event) => setConfirmed(event.target.checked)}
        />
        {settings.confirmation}
      </label>
      <Button
        type="button"
        className="h-auto min-h-11 max-w-full whitespace-normal wrap-anywhere"
        disabled={!confirmed || busy}
        onClick={() => void publish()}
      >
        {busy ? "Enviando revisão…" : "Criar PR para revisão"}
      </Button>
      {result?.kind === "error" ? <p role="alert">{result.text}</p> : null}
    </div>
  );
}
