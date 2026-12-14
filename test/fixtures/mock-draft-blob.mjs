import { createRequire } from "node:module";

import { mockEditorialGitHub } from "./mock-editorial-github.mjs";

const require = createRequire(import.meta.url);
// Mock the SDK's own dispatcher version without making the fixture an app dependency.
const fromBlobSdk = createRequire(require.resolve("@vercel/blob"));
const { MockAgent, setGlobalDispatcher } = fromBlobSdk("undici");

const agent = new MockAgent();
agent.disableNetConnect();
agent.enableNetConnect("127.0.0.1");
setGlobalDispatcher(agent);
mockEditorialGitHub(agent);

const token = "vercel_blob_rw_draftfixture_local-only";
const path = "/portfolio-admin/v1/drafts/experiences.json";
const authHeaders = { authorization: `Bearer ${token}` };
const blobUrl = `https://draftfixture.private.blob.vercel-storage.com${path}`;
let record = null;

function reply(statusCode, data = "", headers = {}) {
  return { statusCode, data, responseOptions: { headers } };
}

agent
  .get(new URL(blobUrl).origin)
  .intercept({ path: `${path}?cache=0`, method: "GET", headers: authHeaders })
  .reply(() =>
    record
      ? reply(200, record.content, {
          etag: record.etag,
          "Content-Type": "application/json",
        })
      : reply(404)
  )
  .persist();

agent
  .get("http://127.0.0.1:4183")
  .intercept({
    path: /^\/fake-blob\/\?pathname=portfolio-admin%2Fv1%2Fdrafts%2Fexperiences\.json$/,
    method: "PUT",
    headers: {
      ...authHeaders,
      "x-vercel-blob-access": "private",
      "x-add-random-suffix": "0",
    },
  })
  .reply(({ body, headers }) => {
    const input = typeof body === "string" ? body : body.toString();
    const draft = JSON.parse(input);
    if (
      draft.content?.experiences.some(
        (experience) =>
          experience.translations.en.title === "Fixture: storage unavailable"
      )
    ) {
      return reply(403, { error: { code: "forbidden" } });
    }

    const requestHeaders = new Headers(headers);
    if (record && requestHeaders.get("x-if-match") !== record.etag) {
      return reply(412, { error: { code: "precondition_failed" } });
    }
    if (!record && requestHeaders.get("x-allow-overwrite") !== "0") {
      return reply(400, { error: { code: "bad_request" } });
    }

    const etag = `"${draft.revision}"`;
    record = { content: input, etag };
    return reply(200, {
      url: blobUrl,
      downloadUrl: `${blobUrl}?download=1`,
      pathname: path.slice(1),
      etag,
      contentType: "application/json",
    });
  })
  .persist();

const history = new Map();
const historyPath = /^\/portfolio-admin\/v1\/publications\/\d+\.json\?cache=0$/;
const historyOrigin = new URL(blobUrl).origin;
const blobApi = agent.get("http://127.0.0.1:4183");

agent
  .get(historyOrigin)
  .intercept({ path: historyPath, method: "GET", headers: authHeaders })
  .reply(({ path }) => {
    const stored = history.get(path.split("?")[0].slice(1));
    return stored
      ? reply(200, stored.content, {
          etag: stored.meta.etag,
          "Content-Type": "application/json",
        })
      : reply(404);
  })
  .persist();

blobApi
  .intercept({
    path: /^\/fake-blob\/\?pathname=portfolio-admin%2Fv1%2Fpublications%2F\d+\.json$/,
    method: "PUT",
    headers: {
      ...authHeaders,
      "x-vercel-blob-access": "private",
      "x-allow-overwrite": "0",
    },
  })
  .reply(({ path, body }) => {
    const pathname = new URLSearchParams(path.split("?")[1]).get("pathname");
    if (history.has(pathname))
      return reply(409, { error: { code: "blob_already_exists" } });
    const content = typeof body === "string" ? body : body.toString();
    const record = JSON.parse(content);
    if ("content" in record || "token" in record)
      return reply(400, { error: { code: "bad_request" } });
    const url = `${historyOrigin}/${pathname}`;
    const meta = {
      pathname,
      url,
      downloadUrl: `${url}?download=1`,
      etag: `"${record.revision}"`,
      contentType: "application/json",
      size: content.length,
      uploadedAt: record.recordedAt,
    };
    history.set(pathname, { content, meta });
    return reply(200, meta);
  })
  .persist();

blobApi
  .intercept({
    path: /^\/fake-blob\/?\?limit=20&prefix=portfolio-admin%2Fv1%2Fpublications%2F$/,
    method: "GET",
    headers: authHeaders,
  })
  .reply(() =>
    reply(200, {
      blobs: Array.from(history.values(), (entry) => entry.meta),
      hasMore: false,
    })
  )
  .persist();

function mockJsonDraft(section) {
  const profilePath = `/portfolio-admin/v1/drafts/${section}.json`;
  const profileUrl = `${new URL(blobUrl).origin}${profilePath}`;
  let profile = null;

  agent
    .get(new URL(profileUrl).origin)
    .intercept({
      path: `${profilePath}?cache=0`,
      method: "GET",
      headers: authHeaders,
    })
    .reply(() =>
      profile
        ? reply(200, profile.content, {
            etag: profile.etag,
            "Content-Type": "application/json",
          })
        : reply(404)
    )
    .persist();

  agent
    .get("http://127.0.0.1:4183")
    .intercept({
      path: `/fake-blob/?pathname=${encodeURIComponent(profilePath.slice(1))}`,
      method: "PUT",
      headers: {
        ...authHeaders,
        "x-vercel-blob-access": "private",
        "x-add-random-suffix": "0",
      },
    })
    .reply(({ body, headers }) => {
      const input = typeof body === "string" ? body : body.toString();
      const draft = JSON.parse(input);
      const request = new Headers(headers);
      const precondition = profile
        ? request.get("x-if-match") === profile.etag
        : request.get("x-allow-overwrite") === "0";
      if (!precondition)
        return reply(412, { error: { code: "precondition_failed" } });
      const etag = `"${draft.revision}"`;
      profile = { content: input, etag };
      return reply(200, {
        url: profileUrl,
        downloadUrl: `${profileUrl}?download=1`,
        pathname: profilePath.slice(1),
        etag,
        contentType: "application/json",
      });
    })
    .persist();
}
mockJsonDraft("seo");
mockJsonDraft("profile");
mockJsonDraft("technologies");
mockJsonDraft("copy");
mockJsonDraft("projects");

mockJsonDraft("resume-en");
mockJsonDraft("resume-pt-BR");
