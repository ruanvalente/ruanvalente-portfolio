import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { projectCatalogFixture } from "@/test/fixtures/project-catalog";
import { technologyCatalogFixture } from "@/test/fixtures/technology-catalog";
import { ProjectEditor } from "./project-editor";

const baseSha = "a".repeat(40);
const revision = "35e5844d-5552-49d5-b8ea-0080e4c5ff9b";
const initial = () => ({
  baseSha,
  revision: null,
  catalog: projectCatalogFixture(),
});
const button = (name: string) => screen.getByRole("button", { name });
const click = (name: string) => fireEvent.click(button(name));
const change = (name: string, value: string) =>
  fireEvent.change(screen.getByLabelText(name, { exact: true }), {
    target: { value },
  });
const setup = (draft = initial(), active = baseSha) =>
  render(
    <ProjectEditor
      initial={draft}
      activeBase={active}
      technologies={technologyCatalogFixture().items}
    />
  );

afterEach(() => vi.unstubAllGlobals());

it("creates, edits and orders a bilingual project before saving and previewing", async () => {
  const fetcher = vi.fn((_path: string, request: RequestInit) => {
    const { catalog } = JSON.parse(String(request.body));
    return Promise.resolve(Response.json({ baseSha, revision, catalog }));
  });
  vi.stubGlobal("fetch", fetcher);
  setup();

  click("Novo projeto");
  change("Título (PT-BR)", "Projeto de QA");
  change("Descrição (PT-BR)", "Descrição curta.");
  change("Categoria do projeto", "tools");
  change("Tecnologias do projeto", "react");
  click("Adicionar link");
  change("Tipo do link 1", "demo");
  change("URL do link 1", "https://example.com/qa");
  fireEvent.click(screen.getByRole("radio", { name: /^EN/ }));
  change("Título (EN)", "QA project");
  change("Descrição (EN)", "Synthetic description.");
  change("Modelo de destaque", "ninho");
  click("Fixar como destaque");
  click("Subir Projeto de QA");
  click("Desafixar destaque");
  click("Subir Projeto de QA");
  click("Fixar como destaque");
  click("Remover link 1");
  click("Adicionar link");
  change("Tipo do link 1", "demo");
  change("URL do link 1", "https://example.com/qa");
  fireEvent.click(
    screen.getByRole("checkbox", { name: "Ocultar no portfólio" })
  );
  expect(
    screen.queryByRole("link", { name: "Prévia dos projetos" })
  ).toBeNull();

  click("Salvar rascunho");
  expect(
    await screen.findByRole("link", { name: "Prévia dos projetos" })
  ).toHaveAttribute("href", expect.stringContaining(revision));
  const sent = JSON.parse(String(fetcher.mock.calls[0][1].body)).catalog;
  expect(
    sent.projects.find((project: { hidden: boolean }) => project.hidden)
  ).toMatchObject({
    domain: "tools",
    translations: {
      en: { title: "QA project" },
      "pt-BR": { title: "Projeto de QA" },
    },
    technologies: ["react"],
    links: [{ kind: "demo", href: "https://example.com/qa" }],
  });
});

it("shows validation failure and avoids sending an unsafe link", async () => {
  const fetcher = vi.fn();
  vi.stubGlobal("fetch", fetcher);
  setup();
  click("Adicionar link");
  change("URL do link 2", "http://github.com/owner/repo");
  expect(screen.getByLabelText("URL do link 2", { exact: true })).toBeInvalid();
  click("Salvar rascunho");
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Use um link HTTPS"
  );
  expect(fetcher).not.toHaveBeenCalled();
});

it("keeps edits on a rejected save and requires confirmation for a new base", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({ status: "conflict" }, { status: 409 })
    );
  vi.stubGlobal("fetch", fetcher);
  setup(initial(), "b".repeat(40));
  change("Projeto selecionado", "portfolio");
  change("Título (PT-BR)", "Não perder meu rascunho");
  expect(button("Salvar rascunho")).toBeDisabled();
  fireEvent.click(
    screen.getByRole("checkbox", { name: /Conferi a versão publicada/ })
  );
  click("Salvar rascunho");
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Outra aba salvou ou a base mudou"
  );
  expect(screen.getByLabelText("Título (PT-BR)")).toHaveValue(
    "Não perder meu rascunho"
  );
  expect(JSON.parse(String(fetcher.mock.calls[0][1].body))).toMatchObject({
    rebase: true,
    baseSha: "b".repeat(40),
  });
  await waitFor(() => expect(button("Salvar rascunho")).toBeEnabled());
});
