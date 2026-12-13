import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { PublicationProgress } from "@/lib/admin/publish/status/publication-status";

import { PublicationTimeline } from "./publication-timeline";

const headSha = "a".repeat(40);
const mergeSha = "b".repeat(40);
const pullUrl =
  "https://github.com/ruanvalente/ruanvalente-portfolio/pull/1000";
const open: PublicationProgress = {
  state: "open",
  headSha,
  mergeSha: null,
  currentSha: null,
  ci: { state: "success" },
  codex: { state: "running", headSha },
  mainCI: null,
  production: null,
  checkedAt: "2026-12-13T00:00:00Z",
};
const merged: PublicationProgress = {
  ...open,
  state: "merged",
  mergeSha,
  mainCI: { state: "success" },
  codex: { state: "clean", headSha, evidence: 801 },
  production: { state: "success" },
};

function timeline(
  overrides: Partial<PublicationProgress> = {},
  progress = open
) {
  return render(
    <PublicationTimeline
      pullUrl={pullUrl}
      progress={{ ...progress, ...overrides }}
    />
  );
}

describe("publication timeline", () => {
  it("does not conflate CI, Codex, and human merge", () => {
    timeline();
    for (const text of [
      "Em validação",
      "CI passou",
      "Codex em revisão",
      "Aguardando revisão humana e merge no GitHub",
    ]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
    expect(screen.queryByText(/@codex review/)).not.toBeInTheDocument();
    expect(
      screen.getByText(/O site segue na versão anterior/)
    ).toBeInTheDocument();
  });

  it("explains waiting on Ready for review before a manual fallback is shown", () => {
    const view = timeline({
      state: "draft",
      codex: { state: "draft", headSha },
    });
    expect(screen.getByText("Ready for review")).toBeInTheDocument();
    expect(screen.queryByText(/@codex review/)).not.toBeInTheDocument();
    view.rerender(
      <PublicationTimeline
        pullUrl={pullUrl}
        progress={{ ...open, codex: { state: "waiting", headSha } }}
      />
    );
    expect(screen.getByText(/@codex review/)).toBeInTheDocument();
  });

  it("confirms a publication only when the Vercel result and current alias both point to its merge", () => {
    const view = timeline({ currentSha: headSha }, merged);
    expect(
      screen.queryByText("Publicado", { exact: true })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Ver revisão no GitHub/ })
    ).toHaveAttribute("href", `${pullUrl}#issuecomment-801`);
    view.rerender(
      <PublicationTimeline
        pullUrl={pullUrl}
        progress={{ ...merged, currentSha: mergeSha }}
      />
    );
    expect(screen.getByText("Publicado", { exact: true })).toBeInTheDocument();
  });

  it("reports uncertainty if the served SHA matches but Vercel does not confirm the deployment", () => {
    timeline(
      { currentSha: mergeSha, production: { state: "unknown" } },
      merged
    );
    expect(screen.getByText(/O painel não confirmou/)).toBeInTheDocument();
    expect(
      screen.queryByText(/O site segue na versão anterior/)
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText("Publicado", { exact: true })
    ).not.toBeInTheDocument();
  });

  it.each([
    ["failed", "Falhou"],
    ["pending", "Em deploy"],
    ["unknown", "Status desconhecido"],
  ] as const)(
    "shows %s for this release even when main CI passed",
    (state, label) => {
      timeline({ production: { state } }, merged);
      expect(screen.getByText(label, { exact: true })).toBeInTheDocument();
      expect(
        screen.queryByText("Publicado", { exact: true })
      ).not.toBeInTheDocument();
    }
  );
});
