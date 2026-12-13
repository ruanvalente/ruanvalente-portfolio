import { expect, it } from "vitest";

import type { PublicationProgress } from "@/lib/admin/publish/status/publication-status";

import { presentPublication } from "./publication-presentation";

const headSha = "a".repeat(40);
const mergeSha = "b".repeat(40);
const open: PublicationProgress = {
  state: "open",
  headSha,
  mergeSha: null,
  ci: { state: "success" },
  codex: { state: "waiting", headSha },
  mainCI: null,
  production: null,
  currentSha: null,
  checkedAt: "2026-12-13T21:00:00Z",
};
const merged: PublicationProgress = {
  ...open,
  state: "merged",
  mergeSha,
  mainCI: { state: "success" },
  production: { state: "pending" },
};

it.each([
  [
    { ...open, state: "closed", ci: { state: "failed" } },
    "Encerrado sem publicação",
  ],
  [
    {
      ...open,
      ci: { state: "pending" },
      codex: { state: "findings", headSha },
    },
    "Falhou",
  ],
  [{ ...open, ci: { state: "unknown" } }, "Status desconhecido"],
  [
    { ...open, state: "draft", ci: { state: "unknown" } },
    "Aguardando revisão ou merge",
  ],
  [{ ...merged, mainCI: { state: "failed" } }, "Falhou"],
  [
    { ...merged, production: { state: "success" }, currentSha: headSha },
    "Deploy concluído",
  ],
  [
    {
      ...merged,
      production: { state: "success" },
      currentSha: mergeSha,
      mainCI: { state: "failed" },
    },
    "Publicado",
  ],
] satisfies [PublicationProgress, string][])(
  "preserves the priority of statuses",
  (progress, label) => {
    expect(presentPublication(progress).label).toBe(label);
  }
);

it("keeps a failed CI visible even if an exact production deploy is confirmed", () => {
  expect(
    presentPublication({
      ...merged,
      production: { state: "success" },
      currentSha: mergeSha,
      mainCI: { state: "failed" },
    })
  ).toMatchObject({
    isPublished: true,
    showFailure: true,
    awaitingMerge: false,
  });
});
