import { createHash } from "node:crypto";

const owner = "ruanvalente";
const name = "ruanvalente-portfolio";
const repo = `${owner}/${name}`;
const prefix = `/repos/${repo}`;
const base = "a".repeat(40);
const baseTree = "b".repeat(40);
const token = "editorial-fixture-only";
const hash = (value) => createHash("sha1").update(value).digest("hex");

export function mockEditorialGitHub(agent) {
  const api = agent.get("https://api.github.com");
  const trees = new Map();
  const commits = new Map([[base, { sha: base, tree: { sha: baseTree } }]]);
  const refs = new Map([["main", base]]);
  const pulls = new Map();
  const firstFailures = new Set();

  function intercept(method, path, respond, authorization = `Bearer ${token}`) {
    api
      .intercept({
        path,
        method,
        headers: { authorization },
      })
      .reply((request) => {
        const [statusCode, data = ""] = respond(request);
        return {
          statusCode,
          data,
          responseOptions: { headers: { "Content-Type": "application/json" } },
        };
      })
      .persist();
  }

  intercept(
    "POST",
    "/app/installations/43/access_tokens",
    ({ body }) => {
      const requested = JSON.parse(body);
      const limited =
        requested.repositories?.join(",") === name &&
        requested.permissions?.contents === "write" &&
        requested.permissions?.pull_requests === "write";
      return limited ? [201, { token }] : [403];
    },
    /^Bearer ey/
  );
  intercept("DELETE", "/installation/token", () => [204]);

  intercept(
    "GET",
    /^\/repos\/ruanvalente\/ruanvalente-portfolio\/git\/ref\/heads\/.+$/,
    ({ path }) => {
      const sha = refs.get(path.slice(`${prefix}/git/ref/heads/`.length));
      return sha ? [200, { object: { sha } }] : [404];
    }
  );
  intercept(
    "GET",
    /^\/repos\/ruanvalente\/ruanvalente-portfolio\/git\/commits\/[a-f0-9]{40}$/,
    ({ path }) => {
      const commit = commits.get(path.split("/").at(-1));
      return commit ? [200, commit] : [404];
    }
  );
  intercept("POST", `${prefix}/git/trees`, ({ body }) => {
    const { base_tree, tree } = JSON.parse(body);
    if (
      base_tree !== baseTree ||
      tree.length !== 1 ||
      tree[0].path !== "content/experiences.json"
    )
      return [422];
    const sha = hash(body);
    trees.set(sha, tree[0].content);
    return [201, { sha }];
  });
  intercept("POST", `${prefix}/git/commits`, ({ body }) => {
    const { tree, parents } = JSON.parse(body);
    if (!trees.has(tree) || parents.join(",") !== base) return [422];
    const sha = hash(body);
    const commit = { sha, tree: { sha: tree }, parents: [{ sha: base }] };
    commits.set(sha, commit);
    return [201, commit];
  });
  intercept("POST", `${prefix}/git/refs`, ({ body }) => {
    const { ref, sha } = JSON.parse(body);
    if (!/^refs\/heads\/editorial\/experiences-[a-f0-9]{64}$/.test(ref))
      return [422];
    const branch = ref.slice("refs/heads/".length);
    if (refs.has(branch) || !commits.has(sha)) return [422];
    refs.set(branch, sha);
    return [201, { object: { sha } }];
  });
  intercept(
    "GET",
    /^\/repos\/ruanvalente\/ruanvalente-portfolio\/pulls\?head=.+&state=all$/,
    ({ path }) => {
      const query = new URLSearchParams(path.split("?")[1]);
      const branch = query.get("head")?.slice(owner.length + 1);
      const pull = pulls.get(branch);
      return [200, pull ? [pull] : []];
    }
  );
  intercept("POST", `${prefix}/pulls`, ({ body }) => {
    const input = JSON.parse(body);
    const sha = refs.get(input.head);
    if (!sha || input.base !== "main" || !input.draft || pulls.has(input.head))
      return [422];

    const source = trees.get(commits.get(sha).tree.sha);
    if (
      source.includes("Fixture: primeiro envio indisponível") &&
      !firstFailures.has(input.head)
    ) {
      firstFailures.add(input.head);
      return [503];
    }
    const pull = {
      number: 7000 + pulls.size,
      state: "open",
      draft: true,
      base: { ref: "main", sha: base },
      head: { ref: input.head, sha, repo: { full_name: repo } },
    };
    pulls.set(input.head, pull);
    return [201, pull];
  });
}
