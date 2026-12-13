import { useEffect, useRef, useState } from "react";

import {
  checkReviewedVersion,
  type PublicationCheck,
  type PublicationResult,
  type PublishReview,
  type ReviewedVersion,
} from "@/lib/admin/draft/publication";

export function usePublicationCheck(
  version: ReviewedVersion | null,
  publish?: PublishReview
) {
  const [check, setCheck] = useState<PublicationCheck | "checking">("checking");
  const [result, setResult] = useState<PublicationResult | "sending" | null>(
    null
  );
  const inFlight = useRef(false);

  const revision = version?.revision;
  const baseSha = version?.baseSha;

  useEffect(() => {
    if (!revision || !baseSha) return;
    const controller = new AbortController();
    void checkReviewedVersion({ revision, baseSha }, controller.signal).then(
      (next) => {
        if (!controller.signal.aborted) setCheck(next);
      }
    );
    return () => controller.abort();
  }, [revision, baseSha]);

  async function confirm() {
    if (!version || !publish || inFlight.current) return;
    inFlight.current = true;
    setResult("sending");

    try {
      const current = await checkReviewedVersion(version);
      setResult(current === "ready" ? await publish(version) : current);
    } catch {
      setResult("unavailable");
    } finally {
      inFlight.current = false;
    }
  }

  return { check, result, confirm: () => void confirm() };
}
