import "server-only";

import { parseProfileContent, defaultPortrait } from "@/lib/profile-content";

import { parseProfileDraftVersion } from "./drafts";
import { normalizeProfilePortrait, ProfilePortraitError } from "./portrait";
import { PROFILE_UPLOAD_MAX_BYTES } from "./portrait-contract";

const formMax = PROFILE_UPLOAD_MAX_BYTES + 64 * 1024;

async function boundedBody(stream: ReadableStream<Uint8Array> | null) {
  if (!stream) throw new Error("Missing profile form body");
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;

  try {
    while (true) {
      const next = await reader.read();
      if (next.done) break;
      size += next.value.byteLength;
      if (size > formMax) {
        await reader.cancel();
        throw new ProfilePortraitError("size");
      }
      chunks.push(next.value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

export async function readBoundedEditorialForm(request: Request) {
  const contentType = request.headers.get("content-type");
  if (!contentType?.startsWith("multipart/form-data;"))
    throw new Error("Invalid profile form type");
  if (Number(request.headers.get("content-length")) > formMax)
    throw new ProfilePortraitError("size");

  const body = await boundedBody(request.body);
  return new Response(body.buffer, {
    headers: { "Content-Type": contentType },
  }).formData();
}

export async function readProfileForm(request: Request) {
  const form = await readBoundedEditorialForm(request);
  const version = parseProfileDraftVersion(
    form.get("baseSha"),
    form.get("revision")
  );
  const copy = form.get("translations");
  if (!version || typeof copy !== "string")
    throw new Error("Invalid profile edit");
  const { translations } = parseProfileContent(
    {
      schemaVersion: 1,
      portrait: defaultPortrait,
      translations: JSON.parse(copy),
    },
    true
  );

  const image = form.get("portrait");
  if (typeof image === "string") throw new Error("Invalid profile portrait");
  if (image && image.size > PROFILE_UPLOAD_MAX_BYTES)
    throw new ProfilePortraitError("size");
  const portrait = image
    ? await normalizeProfilePortrait(
        Buffer.from(await image.arrayBuffer()),
        image.type
      )
    : null;
  const rebase = form.get("rebase") === "true" ? { rebase: true as const } : {};
  return { ...version, translations, portrait, ...rebase };
}
