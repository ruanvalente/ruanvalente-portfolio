import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { publishedExperienceDraft } from "@/lib/experiences";
import { DraftPanel } from "./draft-panel";

const content = publishedExperienceDraft();
const saved = {
  revision: "test-revision",
  baseSha: "a".repeat(40),
  persisted: true,
  content,
};
const empty = { ...saved, revision: null, persisted: false };
const fetcher = vi.fn();

const json = (value: unknown, status = 200) => Response.json(value, { status });
const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));

beforeEach(() => {
  fetcher.mockReset();
  vi.stubGlobal("fetch", fetcher);
});
afterEach(() => vi.unstubAllGlobals());

it("loads only when opened and distinguishes a published baseline from a saved draft", async () => {
  fetcher.mockResolvedValueOnce(json(empty));
  render(<DraftPanel />);
  expect(fetcher).not.toHaveBeenCalled();
  click("Abrir rascunho");
  expect(await screen.findByRole("status")).toHaveTextContent(
    "Sem rascunho salvo"
  );
  expect(
    screen.getByRole("button", { name: "Salvar rascunho" })
  ).toBeDisabled();
  expect(fetcher).toHaveBeenCalledWith("/api/admin/drafts/experiences", {
    cache: "no-store",
  });
});

it("can edit two translations on one experience and only confirms save on success", async () => {
  const next = structuredClone(saved);
  next.content.experiences[1].translations.en.title = "";
  next.content.experiences[1].translations["pt-BR"].title = "Novo";
  fetcher.mockResolvedValueOnce(json(empty)).mockResolvedValueOnce(json(next));
  render(<DraftPanel />);
  click("Abrir rascunho");
  const select = await screen.findByLabelText("Experiência");
  fireEvent.change(select, { target: { value: content.experiences[1].id } });
  fireEvent.change(screen.getByLabelText("Cargo (EN)"), {
    target: { value: "" },
  });
  fireEvent.change(screen.getByLabelText("Cargo (PT-BR)"), {
    target: { value: "Novo" },
  });
  expect(screen.getByRole("status")).toHaveTextContent("Alterações não salvas");
  click("Salvar rascunho");
  await waitFor(() =>
    expect(screen.getByRole("status")).toHaveTextContent("Rascunho salvo")
  );
  expect(JSON.parse(fetcher.mock.calls[1][1].body)).toMatchObject({
    operation: "save",
    revision: null,
    baseSha: empty.baseSha,
    content: JSON.parse(JSON.stringify(next.content)),
  });
  expect(screen.getByLabelText("Cargo (PT-BR)")).toHaveValue("Novo");
});

it("does not discard unsaved changes on conflict until explicitly reloading", async () => {
  fetcher
    .mockResolvedValueOnce(json(saved))
    .mockResolvedValueOnce(json({}, 409))
    .mockResolvedValueOnce(json(saved));
  render(<DraftPanel />);
  click("Abrir rascunho");
  const pt = await screen.findByLabelText("Cargo (PT-BR)");
  fireEvent.change(pt, { target: { value: "Minha edição" } });
  click("Salvar rascunho");
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Outra aba salvou"
  );
  expect(pt).toHaveValue("Minha edição");
  expect(
    screen.getByRole("button", { name: "Salvar rascunho" })
  ).toBeDisabled();
  click("Carregar versão salva");
  await waitFor(() =>
    expect(pt).toHaveValue(content.experiences[0].translations["pt-BR"].title)
  );
});

it("asks for explicit confirmation before discarding a stored draft", async () => {
  fetcher.mockResolvedValueOnce(json(saved)).mockResolvedValueOnce(json(empty));
  render(<DraftPanel />);
  click("Abrir rascunho");
  await screen.findByRole("button", { name: "Descartar rascunho" });
  click("Descartar rascunho");
  click("Cancelar");
  expect(fetcher).toHaveBeenCalledTimes(1);
  click("Descartar rascunho");
  click("Confirmar descarte");
  await waitFor(() =>
    expect(screen.getByRole("status")).toHaveTextContent("Sem rascunho salvo")
  );
  expect(JSON.parse(fetcher.mock.calls[1][1].body)).toEqual({
    operation: "discard",
    revision: saved.revision,
    baseSha: saved.baseSha,
  });
});

it.each([
  [401, "Sua sessão expirou"],
  [503, "Não foi possível acessar"],
  [400, "não passou na validação"],
])(
  "displays the failure when a request returns %s",
  async (status, expected) => {
    fetcher.mockResolvedValueOnce(json({}, status));
    render(<DraftPanel />);
    click("Abrir rascunho");
    expect(await screen.findByRole("alert")).toHaveTextContent(expected);
  }
);

it("handles disconnected storage without reporting a successful save", async () => {
  fetcher.mockRejectedValueOnce(new Error("offline"));
  render(<DraftPanel />);
  click("Abrir rascunho");
  expect(await screen.findByRole("alert")).toHaveTextContent("Tente novamente");
  expect(screen.queryByText("Rascunho salvo")).not.toBeInTheDocument();
});

it("disables editing and does not confirm a save while the request is pending", async () => {
  let finishSave!: (response: Response) => void;
  const response = new Promise<Response>((resolve) => {
    finishSave = resolve;
  });
  const result = structuredClone(saved);
  result.content.experiences[0].translations["pt-BR"].title = "Novo cargo";

  fetcher.mockResolvedValueOnce(json(empty)).mockReturnValueOnce(response);
  render(<DraftPanel />);
  click("Abrir rascunho");
  const input = await screen.findByLabelText("Cargo (PT-BR)");
  fireEvent.change(input, { target: { value: "Novo cargo" } });
  click("Salvar rascunho");

  expect(screen.getByRole("status")).toHaveTextContent("Aguarde…");
  expect(input).toBeDisabled();
  expect(
    screen.getByRole("button", { name: "Salvar rascunho" })
  ).toBeDisabled();
  expect(screen.queryByText("Rascunho salvo")).not.toBeInTheDocument();

  await act(async () => finishSave(json(result)));
  expect(screen.getByRole("status")).toHaveTextContent("Rascunho salvo");
  expect(input).toBeEnabled();
  expect(input).toHaveValue("Novo cargo");
});
