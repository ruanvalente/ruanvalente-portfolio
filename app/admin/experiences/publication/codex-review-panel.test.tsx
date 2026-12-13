import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { CodexReviewPanel } from "./codex-review-panel";

const initial = "a".repeat(40);
const updated = "b".repeat(40);
const pull = {
  status: "opened",
  number: 123,
  headSha: initial,
  draft: true,
} as const;

afterEach(() => vi.unstubAllGlobals());

it("refreshes via a read, then removes the old verdict if GitHub cannot be reached", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({ state: "clean", headSha: updated, evidence: 42 })
    )
    .mockRejectedValueOnce(new Error("offline fixture"));
  vi.stubGlobal("fetch", fetcher);
  render(<CodexReviewPanel pull={pull} />);
  expect(screen.getByText("Ready for review")).toBeVisible();
  const button = screen.getByRole("button", {
    name: "Atualizar status da revisão",
  });
  fireEvent.click(button);
  fireEvent.click(button);
  expect(await screen.findByText(/concluída sem pendências/)).toBeVisible();
  expect(fetcher).toHaveBeenCalledExactlyOnceWith(
    "/api/admin/publish/experiences/123/review",
    { cache: "no-store" }
  );
  expect(screen.getByText(updated)).toBeVisible();
  fireEvent.click(button);
  expect(
    await screen.findByText("Não foi possível confirmar a revisão do Codex.")
  ).toBeVisible();
  expect(
    screen.queryByText(/concluída sem pendências/)
  ).not.toBeInTheDocument();
  expect(screen.getByText(updated)).toBeVisible();
  expect(screen.getByText("Último commit conhecido:")).toBeVisible();
});

it("does not present an unrecognized response as completed", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValue(
        Response.json({ state: "approved", headSha: initial, evidence: 42 })
      )
  );
  render(<CodexReviewPanel pull={{ ...pull, draft: false }} />);
  expect(screen.getByText(/Consulte o status/)).toBeVisible();
  fireEvent.click(
    screen.getByRole("button", { name: "Atualizar status da revisão" })
  );
  expect(
    await screen.findByText("Não foi possível confirmar a revisão do Codex.")
  ).toBeVisible();
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
});
