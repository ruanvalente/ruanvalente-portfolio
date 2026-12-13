export const PROFILE_PORTRAIT_SIZE = 460;
export const PROFILE_UPLOAD_MAX_BYTES = 2 * 1024 * 1024;
export const PROFILE_PORTRAIT_MAX_BYTES = 27_279;
export const PROFILE_ACCEPTED_IMAGES = "image/jpeg,image/png,image/webp";

export type ProfilePortraitErrorCode =
  "size" | "type" | "dimensions" | "image-budget";

export type DraftPortrait = {
  path: string;
  base64: string;
};
