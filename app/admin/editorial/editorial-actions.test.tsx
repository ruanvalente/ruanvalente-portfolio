import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import { EditorialActions } from "./editorial-actions";

it("uses the editor's actions without submitting an enclosing form", async () => {
  const user = userEvent.setup();
  const save = vi.fn();
  const preview = vi.fn();
  const submit = vi.fn();
  render(
    <form onSubmit={submit}>
      <EditorialActions advance="preview" onAdvance={preview} onSave={save} />
    </form>
  );

  await user.tab();
  expect(screen.getByRole("button", { name: "Salvar rascunho" })).toHaveFocus();
  await user.keyboard("{Enter}");
  await user.tab();
  expect(screen.getByRole("button", { name: "Prévia" })).toHaveFocus();
  await user.keyboard(" ");

  expect(save).toHaveBeenCalledOnce();
  expect(preview).toHaveBeenCalledOnce();
  expect(submit).not.toHaveBeenCalled();
});

it("retains focus while saving, blocks activation and announces an error", async () => {
  const user = userEvent.setup();
  const save = vi.fn();
  const review = vi.fn();
  const editor = (pending: boolean, error?: string) => (
    <EditorialActions
      advance="review"
      onAdvance={review}
      onSave={save}
      pending={pending}
      error={error}
      notice="O site publicado não muda."
    />
  );
  const { rerender } = render(editor(false));
  const saveButton = screen.getByRole("button", { name: "Salvar rascunho" });
  const reviewButton = screen.getByRole("button", {
    name: "Revisar publicação",
  });
  await user.tab();

  rerender(editor(true));
  expect(saveButton).toHaveFocus();
  expect(saveButton).toHaveAttribute("aria-disabled", "true");
  expect(reviewButton).toHaveAttribute("aria-disabled", "true");
  expect(screen.getByRole("status")).toHaveTextContent("Salvando rascunho…");
  await user.keyboard("{Enter}");
  await user.click(reviewButton);
  expect(save).not.toHaveBeenCalled();
  expect(review).not.toHaveBeenCalled();

  rerender(editor(false, "Não foi possível salvar. Tente novamente."));
  expect(screen.getByRole("alert")).toHaveTextContent(
    "Não foi possível salvar."
  );
  expect(screen.getByRole("status")).toHaveTextContent(
    "O site publicado não muda."
  );
  await user.click(saveButton);
  expect(save).toHaveBeenCalledOnce();
});

it("can show only review, and blocks unavailable actions independently", async () => {
  const user = userEvent.setup();
  const review = vi.fn();
  const save = vi.fn();
  const { rerender } = render(
    <EditorialActions advance="review" onAdvance={review} advanceDisabled />
  );
  const reviewButton = screen.getByRole("button", {
    name: "Revisar publicação",
  });
  expect(screen.queryByRole("button", { name: "Salvar rascunho" })).toBeNull();
  await user.click(reviewButton);
  expect(review).not.toHaveBeenCalled();

  rerender(
    <EditorialActions
      advance="review"
      onAdvance={review}
      onSave={save}
      saveDisabled
    />
  );
  await user.click(screen.getByRole("button", { name: "Salvar rascunho" }));
  await user.click(reviewButton);
  expect(save).not.toHaveBeenCalled();
  expect(review).toHaveBeenCalledOnce();
});
