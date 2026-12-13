import type { Language } from "@/types";

export const profileFieldLimits = {
  role: 100,
  subtitle: 220,
  introduction: 600,
  mobileIntroduction: 200,
  portraitAlt: 160,
  aboutTitle: 100,
  aboutEmphasis: 50,
  aboutHeading: 100,
  aboutFirst: 1_000,
  aboutSecond: 1_000,
  aboutThird: 1_000,
  location: 120,
  position: 140,
  education: 160,
} as const;

export type ProfileField = keyof typeof profileFieldLimits;
export type ProfileCopy = Record<ProfileField, string>;
export type ProfileContent = {
  schemaVersion: 1;
  portrait: string;
  translations: Record<Language, ProfileCopy>;
};

export const defaultPortrait = "/ruanvalente-avatar.jpg";
const replacementPortrait = /^\/portfolio-profile-[a-f0-9]{32}\.webp$/;
const fields = Object.keys(profileFieldLimits) as ProfileField[];

function fieldsOf(value: unknown, path: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`Invalid profile object at ${path}`);
  }
  return value as Record<string, unknown>;
}

function parseCopy(
  input: unknown,
  lang: Language,
  draft: boolean
): ProfileCopy {
  const copy = fieldsOf(input, lang);
  return Object.fromEntries(
    fields.map((field) => {
      const text = copy[field];
      if (
        typeof text !== "string" ||
        text.length > profileFieldLimits[field] ||
        (!draft && !text.trim())
      ) {
        throw new Error(`Invalid profile text at ${lang}.${field}`);
      }
      return [field, text];
    })
  ) as ProfileCopy;
}

export function isProfilePortrait(value: unknown): value is string {
  return (
    typeof value === "string" &&
    (value === defaultPortrait || replacementPortrait.test(value))
  );
}

export function parseProfileContent(
  input: unknown,
  draft = false
): ProfileContent {
  const { schemaVersion, portrait, translations } = fieldsOf(input, "profile");
  if (schemaVersion !== 1) throw new Error("Invalid profile schema");
  if (!isProfilePortrait(portrait)) throw new Error("Invalid profile portrait");

  const copy = fieldsOf(translations, "translations");
  return {
    schemaVersion,
    portrait,
    translations: {
      en: parseCopy(copy.en, "en", draft),
      "pt-BR": parseCopy(copy["pt-BR"], "pt-BR", draft),
    },
  };
}
