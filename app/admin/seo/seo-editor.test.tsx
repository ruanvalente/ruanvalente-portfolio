import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";

import source from "@/content/seo.json";
import { SeoEditor } from "./seo-editor";

const baseSha = "a".repeat(40);
const revision = "c20bbb24-16ce-4d3e-9700-64c083286820";
const initial = { content: source, images: {}, revision, baseSha };
afterEach(() => vi.unstubAllGlobals());

it("edits both languages and links only the exact saved revision", async () => {
  const user = userEvent.setup();
  const save = vi.fn().mockResolvedValue(
    Response.json({
      ...initial,
      content: { ...source, en: { ...source.en, title: "QA in English" } },
    })
  );
  vi.stubGlobal("fetch", save);
  render(<SeoEditor initial={initial} activeBase={baseSha} />);
  expect(
    screen.getByRole("button", { name: "Salvar rascunho" })
  ).toBeDisabled();
  await user.click(screen.getByRole("radio", { name: /^EN/ }));
  const field = screen.getByLabelText("Título da página");
  await user.clear(field);
  await user.type(field, "QA in English");
  expect(
    screen.queryByRole("link", { name: "Prévia de SEO" })
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Salvar rascunho" }));
  expect(
    await screen.findByRole("link", { name: "Prévia de SEO" })
  ).toHaveAttribute("href", `/admin/seo/previa?revision=${revision}&lang=en`);
  const form = save.mock.calls[0][1].body as FormData;
  expect(JSON.parse(String(form.get("content"))).en.title).toBe(
    "QA in English"
  );
});

it("requires explicit confirmation for a changed base and preserves the form on conflict", async () => {
  const user = userEvent.setup();
  const save = vi
    .fn()
    .mockResolvedValue(Response.json({ status: "conflict" }, { status: 409 }));
  vi.stubGlobal("fetch", save);
  const newBase = "b".repeat(40);
  render(<SeoEditor initial={initial} activeBase={newBase} />);
  const field = screen.getByLabelText("Descrição da página");
  await user.clear(field);
  await user.type(field, "Uma descrição preservada.");
  const button = screen.getByRole("button", { name: "Salvar rascunho" });
  expect(button).toBeDisabled();
  await user.click(
    screen.getByRole("checkbox", { name: /conferi a versão atual/i })
  );
  await user.click(button);
  expect(await screen.findByRole("alert")).toHaveTextContent(
    /continua nesta aba/
  );
  expect(field).toHaveValue("Uma descrição preservada.");
  const form = save.mock.calls[0][1].body as FormData;
  expect(form.get("rebase")).toBe("true");
  expect(form.get("baseSha")).toBe(newBase);
});

it("offers alternative text for files and prevents a second unsaved upload in another locale", async () => {
  const user = userEvent.setup();
  const save = vi.fn().mockRejectedValue(new Error("simulated"));
  vi.stubGlobal("fetch", save);
  render(<SeoEditor initial={initial} activeBase={baseSha} />);
  await user.upload(
    screen.getByLabelText("Imagem de compartilhamento"),
    new File(["fake PNG"], "example.png", { type: "image/png" })
  );
  await user.type(
    screen.getByLabelText("Texto alternativo da imagem"),
    "Imagem fictícia"
  );
  await user.click(screen.getByRole("radio", { name: /^EN/ }));
  expect(screen.getByLabelText("Imagem de compartilhamento")).toBeDisabled();
  await user.click(screen.getByRole("radio", { name: /^PT-BR/ }));
  await user.click(screen.getByRole("button", { name: "Usar imagem padrão" }));
  expect(screen.queryByLabelText("Texto alternativo da imagem")).toBeNull();
  await user.click(screen.getByRole("button", { name: "Salvar rascunho" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    /Não foi possível salvar/
  );
  const form = save.mock.calls[0][1].body as FormData;
  expect(form.get("reset")).toBe("true");
  expect(form.get("language")).toBe("pt-BR");
});
