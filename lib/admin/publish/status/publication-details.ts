import "server-only";

import { draftConfig } from "@/lib/admin/draft/store";

import {
  EDITORIAL_REPO,
  publisherConfig,
  withEditorialGitHub,
} from "../github";
import { isGitHubNumber } from "../review-contract";
import { readPublicationRecord, type PublicationRecord } from "./history";
import {
  readPublicationProgress,
  type PublicationProgress,
} from "./publication-status";

type PublicationStatus =
  | { kind: "confirmed"; progress: PublicationProgress; pullUrl: string }
  | { kind: "unavailable" };

export type PublicationDetailsData = {
  number: number;
  record: PublicationRecord | null;
  status: PublicationStatus;
};

async function loadRecord(number: number) {
  const config = draftConfig();
  if (!config) return null;
  try {
    return await readPublicationRecord(config.token, number);
  } catch {
    return null;
  }
}

async function loadStatus(number: number): Promise<PublicationStatus | null> {
  const config = publisherConfig();
  if (!config) return { kind: "unavailable" };

  try {
    const progress = await withEditorialGitHub(
      config,
      (github) => readPublicationProgress(github, number),
      "review"
    );
    if (!progress) return null;
    return {
      kind: "confirmed",
      progress,
      pullUrl: `https://github.com/${EDITORIAL_REPO}/pull/${number}`,
    };
  } catch {
    return { kind: "unavailable" };
  }
}

export async function loadPublicationDetails(
  routeNumber: string
): Promise<PublicationDetailsData | null> {
  const number = Number(routeNumber);
  if (!/^\d+$/.test(routeNumber) || !isGitHubNumber(number)) return null;

  const [record, status] = await Promise.all([
    loadRecord(number),
    loadStatus(number),
  ]);
  if (!status) return null;
  return { number, record, status };
}
