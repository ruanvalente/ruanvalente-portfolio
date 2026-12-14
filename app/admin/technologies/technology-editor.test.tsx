import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { readPublishedTechnologies } from "@/lib/published-technologies";
import { TechnologyEditor } from "./technology-editor";

const baseSha = "a".repeat(40);
const active = () => ({
  baseSha,
  revision: null,
  catalog: structuredClone(readPublishedTechnologies()),
});
const input = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label, { exact: true }), {
    target: { value },
  });
const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));

afterEach(() => vi.unstubAllGlobals());

it("creates a catalog item with a permanent ID and preview only after saving", async () => {
  const snapshot = active();
  const fetcher = vi.fn((_path: string, request: RequestInit) => {
    const { catalog } = JSON.parse(String(request.body));
    return Promise.resolve(
      Response.json({
        ...snapshot,
        catalog,
        revision: "35e5844d-5552-49d5-b8ea-0080e4c5ff9b",
      })
    );
  });
  vi.stubGlobal("fetch", fetcher);
  render(<TechnologyEditor initial={snapshot} activeBase={baseSha} />);
  input("Nova tecnologia", "Biblioteca QA");
  click("Criar tecnologia");
  input("Nome da tecnologia", "Nome revisado");
  input("Ícone da faixa", "React");
  click("Faixa de destaques");
  input("Adicionar tecnologia", "biblioteca-qa");
  click("Subir Nome revisado");
  expect(
    screen.queryByRole("link", { name: "Prévia do catálogo" })
  ).not.toBeInTheDocument();
  click("Salvar rascunho");
  expect(
    await screen.findByRole("link", { name: "Prévia do catálogo" })
  ).toBeVisible();
  const sent = JSON.parse(String(fetcher.mock.calls[0][1].body)).catalog;
  expect(sent.items.at(-1)).toMatchObject({
    id: "biblioteca-qa",
    name: "Nome revisado",
    icon: "React",
  });
  expect(sent.featured.slice(-2)).toEqual(["biblioteca-qa", "node-js"]);
});

it("keeps archived items visible when already selected, and prevents reselecting them", () => {
  const snapshot = active();
  render(<TechnologyEditor initial={snapshot} activeBase={baseSha} />);
  input("Tecnologia para editar", "react");
  fireEvent.click(screen.getByRole("checkbox", { name: /Arquivar/ }));
  click("Faixa de destaques");
  expect(screen.getByText("React (arquivada)")).toBeVisible();
  click("Remover React desta lista");
  expect(
    within(screen.getByRole("combobox")).queryByRole("option", {
      name: /^React$/,
    })
  ).not.toBeInTheDocument();
});

it("validates incomplete bilingual categories before any request", async () => {
  const snapshot = active();
  const fetcher = vi.fn();
  vi.stubGlobal("fetch", fetcher);
  render(<TechnologyEditor initial={snapshot} activeBase={baseSha} />);
  click("Categorias");
  click("Nova categoria");
  input("Nome da categoria (PT-BR)", "Exemplo");
  click("Salvar rascunho");
  await waitFor(() =>
    expect(screen.getByRole("alert")).toHaveTextContent("Preencha os textos")
  );
  expect(fetcher).not.toHaveBeenCalled();
});
