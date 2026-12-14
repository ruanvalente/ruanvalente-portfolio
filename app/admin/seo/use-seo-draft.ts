import { useRef, useState } from "react";

import { SEO_DRAFT_ENDPOINT, type SeoSnapshot } from "@/lib/admin/seo/contract";
import type { SeoCopy } from "@/lib/seo-content";
import type { Language } from "@/types";

type Media = { language: Language; file: File | null };
type Status = "editing" | "saving" | "saved";
const errors: Record<string, string> = {
  size: "Escolha uma imagem de até 2 MB.",
  type: "Escolha uma imagem JPEG, PNG ou WebP válida e sem animação.",
  dimensions:
    "A imagem precisa ter pelo menos 1200 × 630 e no máximo 4096 px por lado.",
  "image-budget":
    "A imagem não coube no limite de peso. Experimente uma imagem mais simples.",
  conflict: "O rascunho ou a base mudou. Sua edição continua nesta aba.",
  unauthorized: "Sua sessão expirou. Entre novamente sem fechar esta aba.",
  invalid: "Confira os textos e o formato da imagem.",
};
const unavailable = "Não foi possível salvar. Tente novamente.";
type Field = Exclude<keyof SeoCopy, "image">;

export function useSeoDraft(initial: SeoSnapshot) {
  const [snapshot, setSnapshot] = useState(initial);
  const [content, setContent] = useState(initial.content);
  const [media, setMedia] = useState<Media | null>(null);
  const [status, setStatus] = useState<Status>("editing");
  const [error, setError] = useState("");
  const pending = useRef(false);

  function edit(language: Language, field: Field, text: string) {
    setContent((before) => ({
      ...before,
      [language]: { ...before[language], [field]: text },
    }));
    setStatus("editing");
  }

  function selectImage(change: Media | null) {
    setMedia(change);
    setError("");
    setStatus("editing");
  }

  async function save(newBase?: string) {
    if (pending.current) return;
    pending.current = true;
    setStatus("saving");
    setError("");
    const body = new FormData();
    body.set("baseSha", newBase ?? snapshot.baseSha);
    body.set("revision", snapshot.revision ?? "");
    body.set("content", JSON.stringify(content));
    if (newBase) body.set("rebase", "true");
    if (media) {
      body.set("language", media.language);
      if (media.file) body.set("image", media.file);
      else body.set("reset", "true");
    }
    try {
      const response = await fetch(SEO_DRAFT_ENDPOINT, {
        method: "PUT",
        body,
        cache: "no-store",
      });
      if (!response.ok) {
        const { status: reason } = await response.json();
        setError(Object.hasOwn(errors, reason) ? errors[reason] : unavailable);
        setStatus("editing");
        return;
      }
      const next = (await response.json()) as SeoSnapshot;
      setSnapshot(next);
      setContent(next.content);
      setMedia(null);
      setStatus("saved");
    } catch {
      setError(unavailable);
      setStatus("editing");
    } finally {
      pending.current = false;
    }
  }

  return {
    snapshot,
    content,
    media,
    status,
    error,
    edit,
    selectImage,
    save,
    dirty:
      Boolean(media) ||
      JSON.stringify(content) !== JSON.stringify(snapshot.content),
  };
}
