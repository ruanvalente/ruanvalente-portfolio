import "server-only";

import { BlobPreconditionFailedError, get, put } from "@vercel/blob";

import { draftConfig, readDraftJson } from "@/lib/admin/draft/store";
import { isGitSha } from "@/lib/admin/publish/review-contract";
import {
  parseProfileContent,
  type ProfileContent,
} from "@/lib/profile-content";
import { readPublishedProfile } from "@/lib/published-profile";

import { checkedDraftPortrait } from "./portrait";
import { type DraftPortrait } from "./portrait-contract";

const draftPath = "portfolio-admin/v1/drafts/profile.json";
const revisionPattern = /^[a-f0-9-]{36}$/;
const maxRecord = 128 * 1024;

type DraftStore = NonNullable<ReturnType<typeof draftConfig>>;

export type ProfileDraft = {
  revision: string | null;
  baseSha: string;
  profile: ProfileContent;
  portrait: DraftPortrait | null;
};

type StoredProfile = ProfileDraft & { revision: string; schemaVersion: 1 };
type Version = Pick<ProfileDraft, "revision" | "baseSha">;
type ProfileSave = Version & {
  translations: unknown;
  portrait: DraftPortrait | null;
  rebase?: true;
};

function parseStoredProfile(input: unknown): StoredProfile {
  const record = input as Partial<StoredProfile> | null;
  if (
    record?.schemaVersion !== 1 ||
    !isGitSha(record.baseSha) ||
    typeof record.revision !== "string" ||
    !revisionPattern.test(record.revision)
  ) {
    throw new Error("Invalid saved profile revision");
  }
  const profile = parseProfileContent(record.profile, true);
  return {
    schemaVersion: 1,
    revision: record.revision,
    baseSha: record.baseSha,
    profile,
    portrait:
      record.portrait === null
        ? null
        : checkedDraftPortrait(record.portrait, profile.portrait),
  };
}

async function getStoredProfile({ token }: DraftStore) {
  const object = await get(draftPath, {
    token,
    access: "private",
    useCache: false,
    abortSignal: AbortSignal.timeout(4_000),
  });
  if (!object) return null;
  if (object.statusCode !== 200 || !object.blob.etag)
    throw new Error("Profile draft unavailable");
  const record = parseStoredProfile(
    await readDraftJson(object.stream, maxRecord)
  );
  return { record, etag: object.blob.etag };
}

function currentProfile(
  draft: StoredProfile | null,
  baseSha: string
): ProfileDraft {
  if (!draft)
    return {
      revision: null,
      baseSha,
      profile: readPublishedProfile(),
      portrait: null,
    };
  const { revision, profile, portrait } = draft;
  return { baseSha: draft.baseSha, revision, profile, portrait };
}

export async function readProfileDraft(config: DraftStore) {
  return currentProfile(
    (await getStoredProfile(config))?.record ?? null,
    config.baseSha
  );
}

export async function saveProfileDraft(
  config: DraftStore,
  change: ProfileSave
) {
  const stored = await getStoredProfile(config);
  const snapshot = currentProfile(stored?.record ?? null, config.baseSha);
  if (
    change.baseSha !== config.baseSha ||
    change.revision !== snapshot.revision ||
    (change.baseSha !== snapshot.baseSha && !change.rebase)
  ) {
    return null;
  }

  const portrait = change.portrait ?? snapshot.portrait;
  const profile = parseProfileContent(
    {
      schemaVersion: 1,
      portrait: portrait?.path ?? readPublishedProfile().portrait,
      translations: change.translations,
    },
    true
  );
  const record: StoredProfile = {
    schemaVersion: 1,
    baseSha: config.baseSha,
    revision: crypto.randomUUID(),
    profile,
    portrait,
  };

  try {
    await put(draftPath, JSON.stringify(record), {
      token: config.token,
      access: "private",
      contentType: "application/json",
      addRandomSuffix: false,
      ...(stored
        ? { allowOverwrite: true, ifMatch: stored.etag }
        : { allowOverwrite: false }),
      abortSignal: AbortSignal.timeout(4_000),
    });
  } catch (error) {
    if (error instanceof BlobPreconditionFailedError) return null;
    if (!stored && (await getStoredProfile(config))) return null;
    throw error;
  }
  return currentProfile(record, config.baseSha);
}

export function parseProfileDraftVersion(
  baseSha: unknown,
  revision: unknown
): Version | null {
  if (!isGitSha(baseSha)) return null;
  if (revision === "") return { baseSha, revision: null };
  if (typeof revision !== "string" || !revisionPattern.test(revision))
    return null;
  return { baseSha, revision };
}
