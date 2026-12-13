import "server-only";

import { createHash } from "node:crypto";
import sharp, { type Sharp } from "sharp";

import {
  PROFILE_PORTRAIT_MAX_BYTES,
  PROFILE_PORTRAIT_SIZE,
  PROFILE_UPLOAD_MAX_BYTES,
  type DraftPortrait,
  type ProfilePortraitErrorCode,
} from "./portrait-contract";

const formats = {
  "image/jpeg": "jpeg",
  "image/png": "png",
  "image/webp": "webp",
} as const;

const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const maxEdge = 4_096;
const maxPixels = 16_000_000;

export class ProfilePortraitError extends Error {
  constructor(readonly code: ProfilePortraitErrorCode) {
    super(code);
  }
}

function realFormat(bytes: Buffer) {
  if (bytes.subarray(0, 8).equals(pngSignature)) return "png";
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return "jpeg";
  if (
    bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.toString("ascii", 8, 12) === "WEBP"
  )
    return "webp";
  return null;
}

function validateHeader(bytes: Buffer, mime: string) {
  if (!bytes.length || bytes.length > PROFILE_UPLOAD_MAX_BYTES) {
    throw new ProfilePortraitError("size");
  }
  const format = realFormat(bytes);
  if (!format || format !== formats[mime as keyof typeof formats]) {
    throw new ProfilePortraitError("type");
  }
  return format;
}

function withinDimensions(width: number, height: number) {
  return (
    Math.min(width, height) >= PROFILE_PORTRAIT_SIZE &&
    Math.max(width, height) <= maxEdge
  );
}

async function compressProfileImage(input: Sharp) {
  const cropped = input
    .autoOrient()
    .resize(PROFILE_PORTRAIT_SIZE, PROFILE_PORTRAIT_SIZE, { fit: "cover" });
  const preferred = await cropped.clone().webp({ quality: 80 }).toBuffer();
  if (preferred.length <= PROFILE_PORTRAIT_MAX_BYTES) return preferred;

  const compact = await cropped.webp({ quality: 62 }).toBuffer();
  if (compact.length > PROFILE_PORTRAIT_MAX_BYTES) {
    throw new ProfilePortraitError("image-budget");
  }
  return compact;
}

function publishedPortraitPath(bytes: Buffer) {
  const id = createHash("sha256").update(bytes).digest("hex").slice(0, 32);
  return `/portfolio-profile-${id}.webp`;
}

export function checkedDraftPortrait(
  value: unknown,
  path: string
): DraftPortrait {
  const item = value as Partial<DraftPortrait> | null;
  if (
    item?.path !== path ||
    typeof item.base64 !== "string" ||
    item.base64.length > Math.ceil(PROFILE_PORTRAIT_MAX_BYTES / 3) * 4
  ) {
    throw new Error("Invalid stored profile portrait");
  }
  const bytes = Buffer.from(item.base64, "base64");
  if (
    bytes.length > PROFILE_PORTRAIT_MAX_BYTES ||
    realFormat(bytes) !== "webp" ||
    bytes.toString("base64") !== item.base64 ||
    publishedPortraitPath(bytes) !== path
  ) {
    throw new Error("Invalid stored profile portrait");
  }
  return { path, base64: item.base64 };
}

export async function normalizeProfilePortrait(
  bytes: Buffer,
  mime: string
): Promise<DraftPortrait> {
  const format = validateHeader(bytes, mime);
  try {
    const image = sharp(bytes, {
      failOn: "warning",
      limitInputPixels: maxPixels,
    });
    const metadata = await image.metadata();
    if (metadata.format !== format || (metadata.pages ?? 1) !== 1) {
      throw new ProfilePortraitError("type");
    }
    if (!withinDimensions(metadata.width, metadata.height)) {
      throw new ProfilePortraitError("dimensions");
    }

    const optimized = await compressProfileImage(image);
    return {
      path: publishedPortraitPath(optimized),
      base64: optimized.toString("base64"),
    };
  } catch (error) {
    if (error instanceof ProfilePortraitError) throw error;
    throw new ProfilePortraitError("type");
  }
}
