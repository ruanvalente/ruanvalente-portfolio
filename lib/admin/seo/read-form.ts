import "server-only";

import { PROFILE_UPLOAD_MAX_BYTES } from "@/lib/admin/profile/portrait-contract";
import { ProfilePortraitError } from "@/lib/admin/profile/portrait";
import { readBoundedEditorialForm } from "@/lib/admin/profile/read-form";
import { parseSeoContent } from "@/lib/seo-content";
import { seoVersion } from "./contract";
import type { ImageChange } from "./drafts";
import { normalizeSeoImage } from "./media";

async function readMedia(form: FormData): Promise<ImageChange | null> {
  const upload = form.get("image");
  const reset = form.get("reset") === "true";
  if (!upload && !reset) return null;
  const language = form.get("language");
  if (language !== "en" && language !== "pt-BR")
    throw new Error("Idioma inválido");
  if (reset && !upload) return { language, image: null };
  if (!(upload instanceof File) || reset) throw new Error("Imagem inválida");
  if (upload.size > PROFILE_UPLOAD_MAX_BYTES)
    throw new ProfilePortraitError("size");
  return { language, image: await normalizeSeoImage(upload) };
}

export async function readSeoForm(request: Request) {
  const form = await readBoundedEditorialForm(request);
  const revision = form.get("revision");
  const version = seoVersion(
    form.get("baseSha"),
    revision === "" ? null : revision
  );
  const input = form.get("content");
  if (!version || typeof input !== "string")
    throw new Error("Dados de SEO inválidos");
  return {
    ...version,
    content: parseSeoContent(JSON.parse(input), true),
    media: await readMedia(form),
    rebase: form.get("rebase") === "true",
  };
}
