import "server-only";

import { EDITORIAL_REPO, readPublicEditorialStatus } from "../github";
import { isGitHubNumber, isGitSha } from "../review-contract";

export type Signal = {
  state: "unknown" | "pending" | "success" | "failed" | "inactive";
  href?: string;
};

type PublicReader = typeof readPublicEditorialStatus;

const unknown: Signal = { state: "unknown" };
const github = `https://github.com/${EDITORIAL_REPO}`;
const vercelBotId = 35613825;
const projectUrl =
  /^https:\/\/ruanvalente-portfolio-[a-z0-9]+-ruan-valentes-projects\.vercel\.app\/?$/;

type WorkflowRun = {
  id: number;
  path: string;
  head_sha: string;
  head_branch: string;
  event: string;
  status: string;
  conclusion: string | null;
  repository?: { full_name: string };
};

export async function readCI(
  sha: string,
  branch: string,
  event: "push" | "pull_request",
  read: PublicReader = readPublicEditorialStatus
): Promise<Signal> {
  if (!isGitSha(sha)) return unknown;
  const workflow = ".github/workflows/ci.yml";
  const query = new URLSearchParams({
    head_sha: sha,
    branch,
    event,
    per_page: "20",
  });
  const { workflow_runs: runs } = await read<{ workflow_runs: WorkflowRun[] }>(
    `/actions/workflows/ci.yml/runs?${query}`
  );
  const run = runs
    .filter(
      (item) =>
        isGitHubNumber(item.id) &&
        item.path.split("@")[0] === workflow &&
        item.head_sha === sha &&
        item.head_branch === branch &&
        item.event === event &&
        item.repository?.full_name === EDITORIAL_REPO
    )
    .reduce<WorkflowRun | undefined>(
      (latest, item) => (!latest || item.id > latest.id ? item : latest),
      undefined
    );
  if (!run) return unknown;
  const href = `${github}/actions/runs/${run.id}`;
  if (
    ["queued", "in_progress", "requested", "waiting", "pending"].includes(
      run.status
    )
  ) {
    return { state: "pending", href };
  }
  if (run.status !== "completed") return { state: "unknown", href };
  if (run.conclusion === "success") return { state: "success", href };
  if (
    [
      "failure",
      "cancelled",
      "timed_out",
      "action_required",
      "startup_failure",
    ].includes(run.conclusion ?? "")
  ) {
    return { state: "failed", href };
  }
  return { state: "unknown", href };
}

type Deployment = {
  id: number;
  sha: string;
  environment: string;
  original_environment: string;
  creator?: { id: number; type: string };
};

type DeploymentStatus = {
  id: number;
  state: string;
  environment: string;
  environment_url?: string;
  creator?: { id: number; type: string };
};

function fromVercel(value: Deployment | DeploymentStatus) {
  return (
    value.creator?.id === vercelBotId &&
    value.creator.type === "Bot" &&
    value.environment === "Production"
  );
}

export async function readProduction(
  sha: string,
  read: PublicReader = readPublicEditorialStatus
): Promise<Signal> {
  if (!isGitSha(sha)) return unknown;
  const deployments = await read<Deployment[]>(
    `/deployments?sha=${sha}&environment=Production&per_page=20`
  );
  const deployment = deployments
    .filter(
      (item) =>
        isGitHubNumber(item.id) &&
        item.sha === sha &&
        item.original_environment === "Production" &&
        fromVercel(item)
    )
    .reduce<Deployment | undefined>(
      (latest, item) => (!latest || item.id > latest.id ? item : latest),
      undefined
    );
  if (!deployment) return unknown;
  const statuses = await read<DeploymentStatus[]>(
    `/deployments/${deployment.id}/statuses?per_page=1`
  );
  const status = statuses[0];
  if (!status || !fromVercel(status)) return unknown;
  const href = status.environment_url;
  const link = href && projectUrl.test(href) ? { href } : {};
  if (status.state === "success") {
    return link.href ? { state: "success", ...link } : unknown;
  }
  if (status.state === "inactive") return { state: "inactive", ...link };
  if (["error", "failure"].includes(status.state)) {
    return { state: "failed", ...link };
  }
  if (["queued", "pending", "in_progress"].includes(status.state)) {
    return { state: "pending", ...link };
  }
  return unknown;
}
