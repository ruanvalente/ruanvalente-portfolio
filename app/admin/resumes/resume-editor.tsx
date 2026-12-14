"use client";

import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  RESUME_TYPE,
  resumeDraftEndpoint,
  resumeFilename,
  type ResumeSnapshot,
} from "@/lib/admin/resumes/contract";
import { EditorialPublish } from "../editorial/editorial-publish";

const errors: Record<string, string> = {
  format: "Selecione um PDF válido, sem senha e com até 30 páginas.",
  size: "O PDF deve ter até 3 MiB.",
  "revision-changed": "Outra aba alterou este currículo. Recarregue o painel.",
  "base-changed": "O site mudou. Recarregue o painel.",
  unauthorized: "Sua sessão expirou. Entre novamente no painel.",
  unavailable: "Não foi possível atualizar o rascunho.",
};

async function writeResume(
  snapshot: ResumeSnapshot,
  baseSha: string,
  file: File | null
) {
  const headers = new Headers({ "x-resume-base": baseSha });
  if (snapshot.revision) headers.set("x-resume-revision", snapshot.revision);
  if (file) headers.set("Content-Type", RESUME_TYPE);
  const response = await fetch(resumeDraftEndpoint(snapshot.locale), {
    method: file ? "PUT" : "DELETE",
    headers,
    body: file,
    cache: "no-store",
  });
  if (response.ok) return (await response.json()) as ResumeSnapshot;
  const { status } = await response
    .json()
    .catch(() => ({ status: "unavailable" }));
  throw new Error(
    Object.hasOwn(errors, status) ? errors[status] : errors.unavailable
  );
}

export function ResumeEditor({
  initial,
  activeBase,
  canPublish,
}: {
  initial: ResumeSnapshot;
  activeBase: string;
  canPublish: boolean;
}) {
  const [snapshot, setSnapshot] = useState(initial);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const writing = useRef(false);
  const { locale, revision, baseSha, size } = snapshot;
  const label = locale === "en" ? "EN" : "PT-BR";
  const filename = resumeFilename(locale);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (file) await update(file);
  }

  async function update(next: File | null) {
    if (writing.current) return;
    writing.current = true;
    setBusy(true);
    setError("");
    try {
      setSnapshot(await writeResume(snapshot, activeBase, next));
      setFile(null);
      if (picker.current) picker.current.value = "";
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : errors.unavailable);
    } finally {
      writing.current = false;
      setBusy(false);
    }
  }

  return (
    <section
      aria-labelledby={`resume-${locale}`}
      className="min-w-0 space-y-4 rounded-xl border bg-surface p-4 wrap-anywhere"
    >
      <header>
        <h2 id={`resume-${locale}`} className="text-xl font-semibold">
          Currículo {label}
        </h2>
        <p className="text-sm">
          <code>{filename}</code>
        </p>
        <p role="status" className="text-sm">
          {size
            ? `Rascunho privado salvo · ${Math.ceil(size / 1024)} KiB`
            : "Publicado · sem rascunho"}
        </p>
      </header>
      <a
        className="inline-flex min-h-11 items-center underline"
        href={`/${filename}`}
        download
      >
        Baixar PDF publicado ({label})
      </a>
      <form className="space-y-2" onSubmit={(event) => void save(event)}>
        <label htmlFor={`resume-file-${locale}`} className="block font-medium">
          Novo PDF ({label})
        </label>
        <input
          ref={picker}
          id={`resume-file-${locale}`}
          className="block min-h-11 w-full min-w-0 text-[0px] file:mr-0 file:min-h-11 file:max-w-full file:text-[0.8125rem] file:underline sm:file:text-sm"
          type="file"
          accept=".pdf,application/pdf"
          disabled={busy}
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
        />
        <p className="text-sm text-muted-foreground">
          {file?.name ?? "Nenhum PDF selecionado"}
        </p>
        <Button
          type="submit"
          className="h-auto min-h-11 max-w-full whitespace-normal"
          disabled={!file || busy}
        >
          {busy ? "Aguarde…" : `Salvar rascunho (${label})`}
        </Button>
        {error ? (
          <p role="alert" className="text-sm">
            {error}
          </p>
        ) : null}
      </form>
      {revision && size ? (
        <section
          aria-label={`Revisão ${label}`}
          className="space-y-2 border-t pt-4"
        >
          <a
            className="inline-flex min-h-11 items-center underline"
            href={`${resumeDraftEndpoint(locale)}?revision=${revision}`}
            download
          >
            Baixar rascunho privado ({label})
          </a>
          <Button
            type="button"
            variant="outline"
            className="block h-auto min-h-11 max-w-full px-2 whitespace-normal wrap-normal sm:px-4"
            disabled={busy}
            onClick={() => void update(null)}
          >
            Descartar rascunho ({label})
          </Button>
          {baseSha !== activeBase ? (
            <p role="status" className="text-sm">
              A base publicada mudou. Confira o PDF e envie-o novamente para
              criar uma nova revisão.
            </p>
          ) : null}
          <EditorialPublish
            key={revision}
            section={`resume-${locale}`}
            version={{ revision, baseSha }}
            enabled={canPublish}
            valid={!busy && !file && baseSha === activeBase}
          />
        </section>
      ) : null}
    </section>
  );
}
