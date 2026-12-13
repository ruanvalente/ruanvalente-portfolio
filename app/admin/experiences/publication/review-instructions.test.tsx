import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import {
  codexStates,
  type CodexReviewState,
} from "@/lib/admin/publish/review-contract";

import { ReviewInstructions } from "./review-instructions";

const headSha = "a".repeat(40);
const expected = {
  draft: "Ready for review",
  waiting: "Se a revisão automática não começar",
  requested: "Não envie outro pedido",
  running: "Não envie outro pedido",
  clean: null,
  findings: null,
  stale: "Se a revisão automática não começar",
  unavailable: "O painel não aprovou a revisão",
  closed: null,
} satisfies Record<CodexReviewState, string | null>;

it.each(codexStates)("shows the appropriate guidance for %s", (state) => {
  const { container } = render(
    <ReviewInstructions state={state} headSha={headSha} />
  );
  const instruction = expected[state];
  if (instruction) expect(container).toHaveTextContent(instruction);
  else expect(container).toBeEmptyDOMElement();

  if (state === "waiting" || state === "stale") {
    expect(container.querySelector("pre code")?.textContent).toBe(
      `@codex review\n\nCommit: ${headSha}`
    );
  } else {
    expect(screen.queryByText(/@codex review/)).not.toBeInTheDocument();
  }
});
