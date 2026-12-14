import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { publishedExperienceDraft } from "@/lib/experiences";
import { DraftPanel } from "./draft-panel";

vi.mock("@/lib/published-technologies", async (original) => ({
  ...(await original<typeof import("@/lib/published-technologies")>()),
  readPublishedTechnologies: (
    await import("@/test/fixtures/technology-catalog")
  ).technologyCatalogFixture,
}));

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
  render(
    <DraftPanel
      published={content.experiences}
      publishedBaseSha={saved.baseSha}
    />
  );
  expect(fetcher).not.toHaveBeenCalled();
  click("Abrir rascunho");
  expect(
    await screen.findByRole("status", { name: "Estado do rascunho" })
  ).toHaveTextContent("Sem rascunho salvo");
  expect(
    screen.getByRole("button", { name: "Salvar rascunho" })
  ).toHaveAttribute("aria-disabled", "true");
  expect(fetcher).toHaveBeenCalledWith("/api/admin/drafts/experiences", {
    cache: "no-store",
  });
});

it("can edit two translations on one experience and only confirms save on success", async () => {
  const next = structuredClone(saved);
  next.content.experiences[1].translations.en.title = "";
  next.content.experiences[1].translations["pt-BR"].title = "Novo";
  fetcher.mockResolvedValueOnce(json(empty)).mockResolvedValueOnce(json(next));
  render(
    <DraftPanel
      published={content.experiences}
      publishedBaseSha={saved.baseSha}
    />
  );
  click("Abrir rascunho");
  await screen.findByRole("button", { name: "Editar CELK Sistemas" });
  click("Editar CELK Sistemas");
  fireEvent.click(screen.getByRole("radio", { name: /^EN / }));
  fireEvent.change(screen.getByLabelText("Cargo (EN)"), {
    target: { value: "" },
  });
  fireEvent.click(screen.getByRole("radio", { name: /^PT-BR / }));
  fireEvent.change(screen.getByLabelText("Cargo (PT-BR)"), {
    target: { value: "Novo" },
  });
  expect(
    screen.getByRole("status", { name: "Estado do rascunho" })
  ).toHaveTextContent("Alterações não salvas");
  click("Salvar rascunho");
  await waitFor(() =>
    expect(
      screen.getByRole("status", { name: "Estado do rascunho" })
    ).toHaveTextContent("Rascunho salvo")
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
  render(
    <DraftPanel
      published={content.experiences}
      publishedBaseSha={saved.baseSha}
    />
  );
  click("Abrir rascunho");
  const pt = await screen.findByLabelText("Cargo (PT-BR)");
  fireEvent.change(pt, { target: { value: "Minha edição" } });
  click("Salvar rascunho");
  expect(await screen.findByText(/Outra aba salvou/)).toBeVisible();
  expect(pt).toHaveValue("Minha edição");
  expect(
    screen.getByRole("button", { name: "Salvar rascunho" })
  ).toHaveAttribute("aria-disabled", "true");
  click("Carregar versão salva");
  await waitFor(() =>
    expect(pt).toHaveValue(content.experiences[0].translations["pt-BR"].title)
  );
});

it("asks for explicit confirmation before discarding a stored draft", async () => {
  fetcher.mockResolvedValueOnce(json(saved)).mockResolvedValueOnce(json(empty));
  render(
    <DraftPanel
      published={content.experiences}
      publishedBaseSha={saved.baseSha}
    />
  );
  click("Abrir rascunho");
  await screen.findByRole("button", { name: "Descartar rascunho" });
  click("Descartar rascunho");
  click("Cancelar");
  expect(fetcher).toHaveBeenCalledTimes(1);
  click("Descartar rascunho");
  click("Confirmar descarte");
  await waitFor(() =>
    expect(
      screen.getByRole("status", { name: "Estado do rascunho" })
    ).toHaveTextContent("Sem rascunho salvo")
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
    render(
      <DraftPanel
        published={content.experiences}
        publishedBaseSha={saved.baseSha}
      />
    );
    click("Abrir rascunho");
    expect(await screen.findByRole("alert")).toHaveTextContent(expected);
  }
);

it("handles disconnected storage without reporting a successful save", async () => {
  fetcher.mockRejectedValueOnce(new Error("offline"));
  render(
    <DraftPanel
      published={content.experiences}
      publishedBaseSha={saved.baseSha}
    />
  );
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
  render(
    <DraftPanel
      published={content.experiences}
      publishedBaseSha={saved.baseSha}
    />
  );
  click("Abrir rascunho");
  const input = await screen.findByLabelText("Cargo (PT-BR)");
  fireEvent.change(input, { target: { value: "Novo cargo" } });
  click("Salvar rascunho");

  expect(screen.getByText("Salvando rascunho…")).toBeVisible();
  expect(input).toBeDisabled();
  expect(
    screen.getByRole("button", { name: "Salvar rascunho" })
  ).toHaveAttribute("aria-disabled", "true");
  expect(screen.queryByText("Rascunho salvo")).not.toBeInTheDocument();

  await act(async () => finishSave(json(result)));
  expect(
    screen.getByRole("status", { name: "Estado do rascunho" })
  ).toHaveTextContent("Rascunho salvo");
  expect(input).toBeEnabled();
  expect(input).toHaveValue("Novo cargo");
});

it("can save an empty list after explicitly removing the last draft entry", async () => {
  const onlyOne = {
    ...saved,
    content: { ...content, experiences: content.experiences.slice(0, 1) },
  };
  const withoutEntries = { ...saved, content: { ...content, experiences: [] } };
  fetcher
    .mockResolvedValueOnce(json(onlyOne))
    .mockResolvedValueOnce(json(withoutEntries));
  render(
    <DraftPanel
      published={content.experiences}
      publishedBaseSha={saved.baseSha}
    />
  );
  click("Abrir rascunho");
  await screen.findByRole("button", { name: "Remover do rascunho" });
  click("Remover do rascunho");
  click("Confirmar remoção");
  expect(screen.getByText(/Nenhuma experiência no rascunho/)).toBeVisible();

  const beforeSave = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(beforeSave);
  expect(beforeSave.defaultPrevented).toBe(true);

  click("Salvar alterações da lista");
  await waitFor(() =>
    expect(
      screen.getByRole("status", { name: "Estado do rascunho" })
    ).toHaveTextContent("Rascunho salvo")
  );
  expect(JSON.parse(fetcher.mock.calls[1][1].body).content.experiences).toEqual(
    []
  );
  const afterSave = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(afterSave);
  expect(afterSave.defaultPrevented).toBe(false);
});

it("creates a bilingual draft, validates its period, changes visibility and reorders it", async () => {
  fetcher
    .mockResolvedValueOnce(json(empty))
    .mockImplementationOnce((_url, request) =>
      Promise.resolve(
        json({ ...saved, content: JSON.parse(request.body).content })
      )
    );
  render(
    <DraftPanel
      published={content.experiences}
      publishedBaseSha={saved.baseSha}
    />
  );
  click("Abrir rascunho");
  await screen.findByRole("button", { name: "Nova experiência" });
  click("Nova experiência");
  click("Salvar rascunho");
  expect(screen.getByLabelText("Empresa")).toHaveAccessibleDescription(
    "Erro: Informe a empresa."
  );
  expect(fetcher).toHaveBeenCalledTimes(1);

  const change = (label: string, value: string) =>
    fireEvent.change(screen.getByLabelText(label, { exact: true }), {
      target: { value },
    });
  change("Empresa", "Empresa QA");
  change("Mês inicial", "2025-04");
  change("Mês final", "2025-03");
  expect(screen.getByLabelText("Mês final")).toHaveAccessibleDescription(
    "Deixe em branco se for a experiência atual. Erro: O mês final não pode vir antes do mês inicial."
  );
  change("Mês final", "2025-06");
  change("Cargo (PT-BR)", "Frontend QA");
  change("Descrição (PT-BR)", "Teste de rascunho");
  fireEvent.click(screen.getByRole("radio", { name: "EN Pendente" }));
  change("Cargo (EN)", "Frontend QA EN");
  change("Descrição (EN)", "Draft test");
  change("Tecnologias", "react");
  change("Tecnologias", "typescript");
  fireEvent.click(
    screen.getByLabelText("Ocultar esta experiência na próxima publicação")
  );

  click("Voltar");
  click("Ordenar");
  click("Mover para cima: Empresa QA");
  expect(
    screen.getByText("Experiência movida para a posição 4 de 5.")
  ).toBeVisible();
  click("Mover para baixo: Empresa QA");
  click("Mover para cima: Empresa QA");
  click("Salvar alterações da lista");

  await waitFor(() =>
    expect(
      screen.getByRole("status", { name: "Estado do rascunho" })
    ).toHaveTextContent("Rascunho salvo")
  );
  const draft = JSON.parse(fetcher.mock.calls[1][1].body).content;
  expect(draft.experiences[3]).toMatchObject({
    company: "Empresa QA",
    period: { start: "2025-04", end: "2025-06" },
    translations: {
      "pt-BR": { title: "Frontend QA", description: "Teste de rascunho" },
      en: { title: "Frontend QA EN", description: "Draft test" },
    },
    technologies: ["react", "typescript"],
    hidden: true,
  });
});

it("opens the saved revision without replacing unsaved edits", async () => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    }
  );
  fetcher.mockResolvedValueOnce(json(saved));
  const { container } = render(
    <DraftPanel
      published={content.experiences}
      publishedBaseSha={saved.baseSha}
    />
  );
  click("Abrir rascunho");
  const editor = await screen.findByRole("region", {
    name: "Editar experiência",
  });
  const pt = screen.getByLabelText("Cargo (PT-BR)");
  fireEvent.change(pt, { target: { value: "Edição local sem salvar" } });
  fireEvent.click(within(editor).getByRole("button", { name: "Prévia" }));
  expect(
    screen.getByText(/Alterações não salvas não aparecem aqui/)
  ).toBeVisible();

  const frame = container.querySelector("iframe")!;
  expect(frame).toHaveAttribute("sandbox", "allow-same-origin");
  expect(frame.src).toContain(`revision=${saved.revision}`);
  expect(frame.src).not.toContain("Edi%C3%A7%C3%A3o");
  expect(fetcher).toHaveBeenCalledTimes(1);

  click("EN");
  click("Escuro");
  click("Mobile");
  expect(frame.src).toContain("lang=en");
  expect(frame.src).toContain("theme=dark");
  expect(screen.getByRole("button", { name: "Mobile" })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  click("Voltar à edição");
  expect(container.querySelector("iframe")).toBeNull();
  expect(pt).toHaveValue("Edição local sem salvar");
});
