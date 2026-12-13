import { useRef, useState } from "react";

import type { ProfileDraft } from "@/lib/admin/profile/drafts";
import { PROFILE_UPLOAD_MAX_BYTES } from "@/lib/admin/profile/portrait-contract";
import type { ProfileField } from "@/lib/profile-content";
import type { Language } from "@/types";

const issueMessages: Record<string, string> = {
  size: "Escolha uma imagem de até 2 MB.",
  type: "Escolha uma imagem JPEG, PNG ou WebP válida e sem animação.",
  dimensions: "A foto precisa ter no mínimo 460 × 460 e até 4.096 px por lado.",
  "image-budget":
    "A foto não coube no limite de peso. Experimente outra imagem ou um recorte mais simples.",
  conflict:
    "O rascunho ou a versão publicada mudou. Seu texto foi mantido nesta aba; copie-o antes de recarregar.",
  unauthorized: "Sua sessão expirou. Entre novamente sem fechar esta aba.",
  invalid: "Confira os limites de texto e o formato da imagem antes de salvar.",
};
const unavailable = "Não foi possível salvar o rascunho. Tente novamente.";

async function sendDraft(
  snapshot: ProfileDraft,
  translations: ProfileDraft["profile"]["translations"],
  photo: File | null,
  newBase?: string
) {
  const body = new FormData();
  body.set("baseSha", newBase ?? snapshot.baseSha);
  if (newBase) body.set("rebase", "true");
  body.set("revision", snapshot.revision ?? "");
  body.set("translations", JSON.stringify(translations));
  if (photo) body.set("portrait", photo);

  const response = await fetch("/api/admin/drafts/profile", {
    method: "PUT",
    body,
    cache: "no-store",
  });
  if (response.ok) return { snapshot: (await response.json()) as ProfileDraft };
  const { status } = await response.json();
  return {
    error: Object.hasOwn(issueMessages, status)
      ? issueMessages[status]
      : unavailable,
  };
}

export function useProfileDraft(initial: ProfileDraft) {
  const [snapshot, setSnapshot] = useState(initial);
  const [translations, setTranslations] = useState(
    initial.profile.translations
  );
  const [photo, setPhoto] = useState<File | null>(null);
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState("");
  const saving = useRef(false);

  function edit(lang: Language, field: ProfileField, value: string) {
    setTranslations((previous) => ({
      ...previous,
      [lang]: { ...previous[lang], [field]: value },
    }));
    setStatus("idle");
  }

  function selectPhoto(file: File | null) {
    if (file && file.size > PROFILE_UPLOAD_MAX_BYTES) {
      setError(issueMessages.size);
      setPhoto(null);
      return;
    }
    setError("");
    setPhoto(file);
    setStatus("idle");
  }

  async function save(newBase?: string) {
    if (saving.current) return;
    saving.current = true;
    setError("");
    setStatus("saving");
    try {
      const result = await sendDraft(snapshot, translations, photo, newBase);
      if (!result.snapshot) {
        setError(result.error);
        setStatus("idle");
        return;
      }
      setSnapshot(result.snapshot);
      setTranslations(result.snapshot.profile.translations);
      setPhoto(null);
      setStatus("saved");
    } catch {
      setError(unavailable);
      setStatus("idle");
    } finally {
      saving.current = false;
    }
  }

  const saved =
    JSON.stringify(translations) ===
      JSON.stringify(snapshot.profile.translations) && photo === null;
  return {
    snapshot,
    translations,
    status,
    error,
    saved,
    edit,
    selectPhoto,
    save,
  };
}
