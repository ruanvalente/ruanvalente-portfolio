import { adminHeaders } from "@/lib/admin/config";
import {
  authorizeEditorialJsonWrite,
  editorialJsonReply as reply,
} from "@/lib/admin/draft/json-request";
import { draftConfig, readDraftJson } from "@/lib/admin/draft/store";
import {
  createSeoPull,
  PublicationConflict,
} from "@/lib/admin/publish/content-pr";
import {
  publisherConfig,
  withEditorialGitHub,
} from "@/lib/admin/publish/github";
import { seoVersion } from "@/lib/admin/seo/contract";
import { readSeoDraft, reviewSeoDraft } from "@/lib/admin/seo/drafts";

async function confirmation(request: Request) {
  try {
    const input = (await readDraftJson(request.body, 512)) as Record<
      string,
      unknown
    > | null;
    if (input?.confirmed !== true || Object.keys(input).length !== 3)
      return null;
    const version = seoVersion(input.baseSha, input.revision);
    return version?.revision
      ? { ...version, revision: version.revision }
      : null;
  } catch {
    return null;
  }
}

function review(draft: Awaited<ReturnType<typeof readSeoDraft>>) {
  try {
    return { change: reviewSeoDraft(draft) } as const;
  } catch {
    return { change: null, invalid: true } as const;
  }
}

export async function POST(request: Request) {
  try {
    const denied = await authorizeEditorialJsonWrite(request);
    if (denied) return denied;
    const store = draftConfig();
    const publisher = publisherConfig();
    if (!store || !publisher) return reply("unavailable", 503);
    const version = await confirmation(request);
    if (!version) return reply("invalid", 400);
    if (store.baseSha !== version.baseSha) return reply("base-changed", 409);
    const current = async () => {
      const snapshot = await readSeoDraft(store);
      if (
        snapshot.baseSha !== version.baseSha ||
        snapshot.revision !== version.revision
      )
        throw new PublicationConflict("revision-changed");
      return snapshot;
    };
    const result = review(await current());
    if (!result.change)
      return reply("invalid" in result ? "invalid" : "no-changes", 422);
    const change = result.change;
    const pr = await withEditorialGitHub(publisher, (github) =>
      createSeoPull(github, version, change, async () => {
        await current();
      })
    );
    return Response.json(pr, { headers: adminHeaders() });
  } catch (error) {
    if (error instanceof PublicationConflict) return reply(error.reason, 409);
    return reply("unavailable", 503);
  }
}
