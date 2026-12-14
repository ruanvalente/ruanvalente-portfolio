import "server-only";

import { BlobPreconditionFailedError, get, put } from "@vercel/blob";
import { type draftConfig, readDraftJson } from "@/lib/admin/draft/store";
import { readPublishedSeo } from "@/lib/published-seo";
import {
  parseSeoContent,
  seoLanguages,
  type SeoContent,
  type SeoImage,
} from "@/lib/seo-content";
import type { Language } from "@/types";
import { seoVersion, type SeoSnapshot } from "./contract";
import { checkedSeoImage } from "./media";

export type SeoStore = NonNullable<ReturnType<typeof draftConfig>>;
export type ImageChange = { language: Language; image: SeoImage | null };
type SeoRecord = SeoSnapshot & { defaultImages: Language[] };
type SeoChange = Pick<SeoSnapshot, "baseSha" | "revision"> & {
  content: SeoContent;
  media: ImageChange | null;
  rebase: boolean;
};
const path = "portfolio-admin/v1/drafts/seo.json";
const maxRecord = 340 * 1024;
const timeout = () => AbortSignal.timeout(4_000);

function checkedImages(content: SeoContent, input: SeoSnapshot["images"]) {
  const images: SeoSnapshot["images"] = {};
  for (const language of seoLanguages) {
    const image = input?.[language];
    if (image)
      images[language] = checkedSeoImage(image, content[language].image ?? "");
  }
  return images;
}

async function stored({ token }: SeoStore) {
  const blob = await get(path, {
    token,
    access: "private",
    useCache: false,
    abortSignal: timeout(),
  });
  if (!blob) return null;
  if (blob.statusCode !== 200 || !blob.blob.etag)
    throw new Error("SEO draft unavailable");
  const input = (await readDraftJson(
    blob.stream,
    maxRecord
  )) as Partial<SeoRecord> | null;
  const version = seoVersion(input?.baseSha, input?.revision);
  if (!version?.revision) throw new Error("Invalid SEO revision");
  const content = parseSeoContent(input?.content, true);
  const images = checkedImages(content, input?.images ?? {});
  const defaults = Array.isArray(input?.defaultImages)
    ? input.defaultImages
    : [];
  const defaultImages = seoLanguages.filter(
    (lang) => defaults.includes(lang) && content[lang].image === null
  );
  return {
    snapshot: { ...version, content, images },
    defaultImages,
    etag: blob.blob.etag,
  };
}

function fallback(baseSha: string): SeoSnapshot {
  return { baseSha, revision: null, content: readPublishedSeo(), images: {} };
}

export async function readSeoDraft(config: SeoStore) {
  return (await stored(config))?.snapshot ?? fallback(config.baseSha);
}

function nextSnapshot(
  before: SeoSnapshot,
  change: SeoChange,
  baseSha: string,
  defaultImages: Set<Language>
) {
  const content = parseSeoContent(change.content, true);
  const images = { ...before.images };
  const deployed =
    before.baseSha === baseSha ? before.content : readPublishedSeo();

  if (change.media) {
    const { language, image } = change.media;
    if (image) {
      images[language] = image;
      defaultImages.delete(language);
    } else {
      delete images[language];
      defaultImages.add(language);
    }
  }

  // The form can request a reset or upload, but never choose a stored image path.
  for (const language of seoLanguages) {
    content[language].image = defaultImages.has(language)
      ? null
      : (images[language]?.path ?? deployed[language].image);
  }
  return { revision: crypto.randomUUID(), baseSha, content, images };
}

export async function saveSeoDraft(config: SeoStore, change: SeoChange) {
  const current = await stored(config);
  const before = current?.snapshot ?? fallback(config.baseSha);
  if (
    change.revision !== before.revision ||
    change.baseSha !== config.baseSha ||
    (change.baseSha !== before.baseSha && !change.rebase)
  )
    return null;
  const defaultImages = new Set(current?.defaultImages);
  const snapshot = nextSnapshot(before, change, config.baseSha, defaultImages);
  const record: SeoRecord = { ...snapshot, defaultImages: [...defaultImages] };

  try {
    await put(path, JSON.stringify(record), {
      token: config.token,
      access: "private",
      contentType: "application/json",
      addRandomSuffix: false,
      abortSignal: timeout(),
      ...(current
        ? { allowOverwrite: true, ifMatch: current.etag }
        : { allowOverwrite: false }),
    });
  } catch (error) {
    if (
      error instanceof BlobPreconditionFailedError ||
      (!current && (await stored(config)))
    )
      return null;
    throw error;
  }
  return snapshot;
}

export function reviewSeoDraft(draft: SeoSnapshot) {
  const content = parseSeoContent(draft.content);
  const published = readPublishedSeo();
  if (JSON.stringify(content) === JSON.stringify(published)) return null;
  const images = checkedImages(content, draft.images);
  for (const lang of seoLanguages) {
    const { image } = content[lang];
    if (image && image !== published[lang].image && !images[lang])
      throw new Error("A imagem não pertence à revisão salva.");
  }
  return { content, images: Object.values(images) };
}
