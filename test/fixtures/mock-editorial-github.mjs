import { createHash } from "node:crypto";

const owner = "ruanvalente";
const name = "ruanvalente-portfolio";
const repo = `${owner}/${name}`;
const prefix = `/repos/${repo}`;
const base = "a".repeat(40);
const baseTree = "b".repeat(40);
const token = "editorial-fixture-only";
const readToken = "editorial-read-fixture-only";
const hash = (value) => createHash("sha1").update(value).digest("hex");

function reviewComments(mode, count, sha) {
  const bot = { id: 199175422, type: "Bot" };
  if (mode === "automatic") {
    const running = count === 0;
    const code_review = {
      commit_sha: sha,
      status: running ? "running" : "completed",
      has_unresolved_findings: running ? null : false,
    };
    return [
      {
        id: 8001,
        user: bot,
        body: `<!-- codex-pull-request-review-summary -->\n<!-- codex-review-state:v1 ${JSON.stringify({ code_review })} -->`,
      },
    ];
  }
  if (count === 0) return [];
  const manual = {
    id: 8002,
    user: { id: 6674232, type: "User" },
    body: `@codex review\n\nCommit: ${sha}`,
  };
  if (count === 1) return [manual];
  return [
    manual,
    { id: 8003, user: bot, body: "You have reached your Codex usage limit." },
  ];
}

export function mockEditorialGitHub(agent) {
  const api = agent.get("https://api.github.com");
  const trees = new Map();
  const media = new Map();
  const commits = new Map([[base, { sha: base, tree: { sha: baseTree } }]]);
  const refs = new Map([["main", base]]);
  const pulls = new Map();
  const pullsByNumber = new Map();
  const reviewFixtures = new Map();
  const firstFailures = new Set();
  const publications = new Map();

  function intercept(method, path, respond, authorization = `Bearer ${token}`) {
    api
      .intercept({
        path,
        method,
        ...(authorization === null ? {} : { headers: { authorization } }),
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
      if (requested.repositories?.join(",") !== name) return [403];
      const permissions = requested.permissions;
      if (
        permissions?.pull_requests === "read" &&
        Object.keys(permissions).length === 1
      ) {
        return [201, { token: readToken }];
      }
      if (
        permissions?.contents === "write" &&
        permissions?.pull_requests === "write"
      ) {
        return [201, { token }];
      }
      return [403];
    },
    /^Bearer ey/
  );
  intercept("DELETE", "/installation/token", () => [204]);
  intercept(
    "DELETE",
    "/installation/token",
    () => [204],
    `Bearer ${readToken}`
  );
  intercept(
    "GET",
    /^\/repos\/ruanvalente\/ruanvalente-portfolio\/pulls\/\d+$/,
    ({ path }) => {
      const number = Number(path.split("/").at(-1));
      const pull = pullsByNumber.get(number);
      if (!pull) return [404];
      const publication = publications.get(number);
      if (publication?.merge) {
        return [
          200,
          {
            ...pull,
            draft: false,
            state: "closed",
            merged: true,
            merged_at: "2026-12-13T20:00:00Z",
            merge_commit_sha: publication.merge,
          },
        ];
      }
      if (publication) return [200, { ...pull, draft: false }];
      const fixture = reviewFixtures.get(number);
      if (!fixture) return [200, pull];
      const sha =
        fixture.mode === "automatic" && fixture.count >= 3
          ? "e".repeat(40)
          : pull.head.sha;
      return [200, { ...pull, draft: false, head: { ...pull.head, sha } }];
    },
    `Bearer ${readToken}`
  );
  intercept(
    "GET",
    /^\/repos\/ruanvalente\/ruanvalente-portfolio\/issues\/\d+\/comments\?per_page=100$/,
    ({ path }) => {
      const number = Number(path.split("/").at(-2));
      const fixture = reviewFixtures.get(number);
      const pull = pullsByNumber.get(number);
      if (!fixture || !pull) return [404];
      const comments = reviewComments(
        fixture.mode,
        fixture.count,
        pull.head.sha
      );
      fixture.count += 1;
      return [200, comments];
    },
    `Bearer ${readToken}`
  );

  intercept(
    "GET",
    /^\/repos\/ruanvalente\/ruanvalente-portfolio\/actions\/workflows\/ci\.yml\/runs\?.+$/,
    ({ path }) => {
      const query = new URLSearchParams(path.split("?")[1]);
      const sha = query.get("head_sha");
      const branch = query.get("branch");
      const event = query.get("event");
      const pull = Array.from(pulls.values()).find(
        (candidate) => candidate.head.sha === sha
      );
      if (!pull && event === "pull_request")
        return [200, { workflow_runs: [] }];
      const publication = publications.get(pull?.number);
      const run = {
        id: 9001,
        path: ".github/workflows/ci.yml",
        head_sha: sha,
        head_branch: branch,
        event,
        status: "completed",
        conclusion: publication?.red ? "failure" : "success",
        repository: { full_name: repo },
      };
      return [200, { workflow_runs: [run] }];
    },
    null
  );

  const vercelBot = { id: 35613825, type: "Bot" };
  intercept(
    "GET",
    /^\/repos\/ruanvalente\/ruanvalente-portfolio\/deployments\?.+$/,
    ({ path }) => {
      const sha = new URLSearchParams(path.split("?")[1]).get("sha");
      const exact = {
        id: 9000,
        sha,
        environment: "Production",
        original_environment: "Production",
        creator: vercelBot,
      };
      if (sha === base) return [200, [exact]];
      if (sha === "c".repeat(40)) return [200, [{ ...exact, id: 9002 }]];
      return [
        200,
        [
          { ...exact, sha: base },
          { ...exact, environment: "Preview" },
        ],
      ];
    },
    null
  );
  intercept(
    "GET",
    /^\/repos\/ruanvalente\/ruanvalente-portfolio\/deployments\/90(?:00|02)\/statuses\?per_page=1$/,
    ({ path }) => {
      return [
        200,
        [
          {
            id: 9003,
            environment: "Production",
            creator: vercelBot,
            environment_url:
              "https://ruanvalente-portfolio-fixture-ruan-valentes-projects.vercel.app",
            state: path.includes("/9002/") ? "failure" : "success",
          },
        ],
      ];
    },
    null
  );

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
  intercept("POST", `${prefix}/git/blobs`, ({ body }) => {
    const { content, encoding } = JSON.parse(body);
    if (encoding !== "base64" || typeof content !== "string") return [422];
    const sha = hash(content);
    media.set(sha, content);
    return [201, { sha }];
  });

  intercept("POST", `${prefix}/git/trees`, ({ body }) => {
    const { base_tree, tree } = JSON.parse(body);
    if (base_tree !== baseTree) return [422];
    const [content, photo] = tree;
    if (
      tree.length === 1 &&
      /^public\/ruanvalente-resume(?:-en)?\.pdf$/.test(content?.path) &&
      media.has(content.sha)
    ) {
      const sha = hash(body);
      trees.set(sha, "");
      return [201, { sha }];
    }
    const contentOnly =
      [
        "content/experiences.json",
        "content/technologies.json",
        "content/copy.json",
        "content/projects.json",
      ].includes(content?.path) && tree.length === 1;
    const noOtherProfileFiles =
      content?.path === "content/profile.json" && tree.length <= 2;
    if (content?.path === "content/seo.json") {
      const value = JSON.parse(content.content);
      const images = [value.en.image, value["pt-BR"].image].map(
        (path) => `public${path}`
      );
      const assets = tree.slice(1);
      if (
        assets.length > 2 ||
        assets.some(
          ({ path, sha }) =>
            !/^public\/portfolio-og-[a-f0-9]{32}\.webp$/.test(path) ||
            !media.has(sha) ||
            !images.includes(path)
        )
      )
        return [422];
      const sha = hash(body);
      trees.set(sha, content.content);
      return [201, { sha }];
    }
    if (!contentOnly && !noOtherProfileFiles) return [422];
    if (
      photo &&
      (!/^public\/portfolio-profile-[a-f0-9]{32}\.webp$/.test(photo.path) ||
        !media.has(photo.sha))
    )
      return [422];
    if (photo && `public${JSON.parse(content.content).portrait}` !== photo.path)
      return [422];
    const sha = hash(body);
    trees.set(sha, content.content);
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
    if (
      !/^refs\/heads\/editorial\/(?:copy|experiences|profile|technologies|projects|seo|resumes)-[a-f0-9]{64}$/.test(
        ref
      )
    )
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
      comments: 3,
      user: { id: 368299899, type: "Bot" },
      base: { ref: "main", sha: base, repo: { full_name: repo } },
      head: { ref: input.head, sha, repo: { full_name: repo } },
    };
    pulls.set(input.head, pull);
    pullsByNumber.set(pull.number, pull);
    if (source.includes("Fixture: Status")) {
      const merge = source.includes("Status Publicado")
        ? base
        : source.includes("Status Deploy Falhou")
          ? "c".repeat(40)
          : source.includes("Status SHA incorreto")
            ? "d".repeat(40)
            : null;
      publications.set(pull.number, {
        red: source.includes("Status CI Falhou"),
        merge,
      });
      reviewFixtures.set(pull.number, {
        mode: "automatic",
        count: merge ? 1 : 0,
      });
    }
    if (source.includes("Fixture: Codex automático")) {
      reviewFixtures.set(pull.number, { mode: "automatic", count: 0 });
    }
    if (source.includes("Fixture: Codex manual")) {
      reviewFixtures.set(pull.number, { mode: "manual", count: 0 });
    }
    return [201, pull];
  });
}
