import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { readPublishedCopy } from "@/lib/published-copy";
import { CopyEditor } from "./copy-editor";

const baseSha = "a".repeat(40);
const revision = "35e5844d-5552-49d5-b8ea-0080e4c5ff9b";
const initial = () => ({
  baseSha,
  revision: null,
  copy: structuredClone(readPublishedCopy()),
});
const change = (name: string, value: string) =>
  fireEvent.change(screen.getByLabelText(name, { exact: true }), {
    target: { value },
  });
const button = (name: string) => screen.getByRole("button", { name });
const click = (name: string) => fireEvent.click(button(name));

afterEach(() => vi.unstubAllGlobals());

it("edits both languages, changes order, and previews only a saved draft", async () => {
  const fetcher = vi.fn((_url: string, request: RequestInit) =>
    Promise.resolve(
      Response.json({
        baseSha,
        revision,
        copy: JSON.parse(String(request.body)).copy,
      })
    )
  );
  vi.stubGlobal("fetch", fetcher);
  const draft = initial();
  render(<CopyEditor initial={draft} activeBase={baseSha} />);
  click(`Descer princípio ${draft.copy.principles[0]}`);
  change("Título dos princípios (PT-BR)", "Novo título");
  fireEvent.click(screen.getByRole("radio", { name: /^EN/ }));
  change("Título dos princípios (EN)", "New title");
  change("Seção dos textos", "contact");
  change("Endereço público de e-mail", "qa@example.test");
  change("Mensagem de contato (EN)", "Private contact copy");
  expect(screen.queryByRole("link", { name: "Prévia dos textos" })).toBeNull();
  click("Salvar rascunho");
  expect(
    await screen.findByRole("link", { name: "Prévia dos textos" })
  ).toHaveAttribute("href", expect.stringContaining(revision));
  const sent = JSON.parse(String(fetcher.mock.calls[0][1].body)).copy;
  expect(sent.principles.slice(0, 2)).toEqual([
    draft.copy.principles[1],
    draft.copy.principles[0],
  ]);
  expect(sent).toMatchObject({
    contact: { email: "qa@example.test" },
    strings: {
      en: {
        "about.focus.titleSans": "New title",
        "contact.subtitle": "Private contact copy",
      },
      "pt-BR": { "about.focus.titleSans": "Novo título" },
    },
  });
});

it("rejects invalid email locally and keeps local edits on conflict", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({ status: "conflict" }, { status: 409 })
    );
  vi.stubGlobal("fetch", fetcher);
  render(<CopyEditor initial={initial()} activeBase={"b".repeat(40)} />);
  expect(button("Salvar rascunho")).toBeDisabled();
  fireEvent.click(
    screen.getByRole("checkbox", { name: /quero manter estes textos/ })
  );
  change("Seção dos textos", "contact");
  change("Endereço público de e-mail", "invalid");
  click("Salvar rascunho");
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "informe um valor válido"
  );
  expect(fetcher).not.toHaveBeenCalled();
  change("Endereço público de e-mail", "qa@example.test");
  click("Salvar rascunho");
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Outra aba salvou"
  );
  expect(screen.getByLabelText("Endereço público de e-mail")).toHaveValue(
    "qa@example.test"
  );
  expect(JSON.parse(String(fetcher.mock.calls[0][1].body))).toMatchObject({
    rebase: true,
    baseSha: "b".repeat(40),
  });
});
