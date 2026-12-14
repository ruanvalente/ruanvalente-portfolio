import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  DRAFT_BASE_HEADER,
  DRAFT_ENDPOINT,
  type DraftSnapshot,
} from "@/lib/admin/draft/contract";
import type { PublicationResult } from "@/lib/admin/draft/publication";
import { publishedExperienceDraft } from "@/lib/experiences";

import { PublicationReview } from "./publication-review";

const published = publishedExperienceDraft().experiences;
const baseSha = "a".repeat(40);
const revision = "11111111-1111-4111-8111-111111111111";
const newSnapshot = (edit = true): DraftSnapshot => {
  const content = structuredClone(publishedExperienceDraft());
  if (edit)
    content.experiences[0].translations.en.title = "Draft English title";
  return {
    content,
    baseSha,
    revision,
    updatedAt: "2026-12-13T17:00:00Z",
    persisted: true,
  };
};
const fetcher = vi.fn();
const response = (snapshot: DraftSnapshot, liveBase = baseSha) =>
  Response.json(snapshot, { headers: { [DRAFT_BASE_HEADER]: liveBase } });
const cta = () => screen.getByRole("button", { name: "Criar PR para revisão" });

beforeEach(() => {
  fetcher.mockReset();
  vi.stubGlobal("fetch", fetcher);
});
afterEach(() => vi.unstubAllGlobals());

describe("publication confirmation", () => {
  it("shows the warning before the CTA and disables publication without a service", async () => {
    const draft = newSnapshot();
    fetcher.mockResolvedValueOnce(response(draft));
    render(
      <PublicationReview
        snapshot={draft}
        published={published}
        publishedBaseSha={baseSha}
        unsaved={false}
        onBack={vi.fn()}
      />
    );
    expect(
      screen.getByRole("heading", { name: "Revisar publicação" })
    ).toHaveFocus();
    expect(screen.getByText("Draft English title")).toHaveAttribute(
      "lang",
      "en"
    );
    const warning = screen.getByText(
      "O PR será público; o site ainda não muda."
    );
    expect(
      warning.compareDocumentPosition(cta()) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    await screen.findByText("A criação de PR está desativada neste ambiente.");
    expect(cta()).toHaveAttribute("aria-disabled", "true");
    expect(cta()).toHaveAccessibleDescription(/O PR será público/);
    fireEvent.click(cta());
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher).toHaveBeenCalledWith(
      DRAFT_ENDPOINT,
      expect.objectContaining({ cache: "no-store" })
    );
  });

  it.each([
    ["no changes", "Não há alterações", () => newSnapshot(false), false],
    ["unsaved", "Salve as alterações", () => newSnapshot(), true],
    [
      "empty",
      "Mantenha pelo menos",
      () => ({
        ...newSnapshot(),
        content: { schemaVersion: 1 as const, experiences: [] },
      }),
      false,
    ],
    [
      "incomplete",
      "Complete as traduções",
      () => {
        const value = newSnapshot();
        value.content.experiences[0].translations.en.description = "";
        return value;
      },
      false,
    ],
    [
      "unpersisted",
      "Salve as alterações",
      () => ({ ...newSnapshot(), persisted: false, revision: null }),
      false,
    ],
  ] as const)(
    "blocks %s before checking or sending",
    (_, reason, make, unsaved) => {
      const publish = vi.fn();
      render(
        <PublicationReview
          snapshot={make()}
          published={published}
          publishedBaseSha={baseSha}
          unsaved={unsaved}
          onBack={vi.fn()}
          publish={publish}
        />
      );
      expect(screen.getByRole("status")).toHaveTextContent(reason);
      fireEvent.click(cta());
      expect(publish).not.toHaveBeenCalled();
      expect(fetcher).not.toHaveBeenCalled();
    }
  );

  it("sends only the confirmed identifiers through the simulated action and blocks double sends", async () => {
    const draft = newSnapshot();
    let finish!: (value: PublicationResult) => void;
    const publish = vi.fn(
      () =>
        new Promise<PublicationResult>((r) => {
          finish = r;
        })
    );
    fetcher
      .mockResolvedValueOnce(response(draft))
      .mockResolvedValueOnce(response(draft));
    render(
      <PublicationReview
        snapshot={draft}
        published={published}
        publishedBaseSha={baseSha}
        unsaved={false}
        onBack={vi.fn()}
        publish={publish}
      />
    );
    await waitFor(() =>
      expect(cta()).toHaveAttribute("aria-disabled", "false")
    );
    fireEvent.click(cta());
    expect(screen.getByRole("status")).toHaveTextContent(
      "Enviando a revisão confirmada"
    );
    expect(cta()).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(cta());
    await waitFor(() => expect(publish).toHaveBeenCalledTimes(1));
    expect(publish).toHaveBeenCalledWith({ revision, baseSha });
    await act(async () =>
      finish({
        status: "opened",
        number: 123,
        headSha: "d".repeat(40),
        draft: true,
      })
    );
    expect(screen.getByText(/O site ainda não mudou/)).toBeVisible();
    expect(cta()).toHaveAttribute("aria-disabled", "true");
  });

  it("does not call the action when the base changes before confirmation", async () => {
    const draft = newSnapshot();
    const back = vi.fn();
    const publish = vi.fn();
    fetcher
      .mockResolvedValueOnce(response(draft))
      .mockResolvedValueOnce(response(draft, "b".repeat(40)));
    render(
      <PublicationReview
        snapshot={draft}
        published={published}
        publishedBaseSha={baseSha}
        unsaved={false}
        onBack={back}
        publish={publish}
      />
    );
    await waitFor(() =>
      expect(cta()).toHaveAttribute("aria-disabled", "false")
    );
    fireEvent.click(cta());
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("A versão publicada mudou.");
    await waitFor(() => expect(alert).toHaveFocus());
    expect(publish).not.toHaveBeenCalled();
    expect(screen.getByText("Draft English title")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /^Voltar à edição$/ }));
    expect(back).toHaveBeenCalledOnce();
  });

  it("keeps focus on the error and retries the same checked version after a simulated failure", async () => {
    const draft = newSnapshot();
    const publish = vi
      .fn()
      .mockRejectedValueOnce(new Error("fixture"))
      .mockResolvedValueOnce({
        status: "opened",
        number: 123,
        headSha: "d".repeat(40),
        draft: true,
      });
    fetcher.mockImplementation(() => Promise.resolve(response(draft)));
    render(
      <PublicationReview
        snapshot={draft}
        published={published}
        publishedBaseSha={baseSha}
        unsaved={false}
        onBack={vi.fn()}
        publish={publish}
      />
    );
    await waitFor(() =>
      expect(cta()).toHaveAttribute("aria-disabled", "false")
    );
    fireEvent.click(cta());
    const alert = await screen.findByRole("alert");
    await waitFor(() => expect(alert).toHaveFocus());
    expect(alert).toHaveTextContent(
      "Você pode tentar novamente com a mesma revisão."
    );
    fireEvent.click(cta());
    await screen.findByText(/PR aberto no GitHub/);
    expect(publish.mock.calls).toEqual([
      [{ revision, baseSha }],
      [{ revision, baseSha }],
    ]);
  });

  it.each([
    [
      "changed",
      () => response({ ...newSnapshot(), revision: "another-revision" }),
      "A revisão salva mudou",
    ],
    [
      "malformed",
      () =>
        new Response("not JSON", { headers: { [DRAFT_BASE_HEADER]: baseSha } }),
      "Não foi possível conferir",
    ],
    [
      "missing header",
      () => Response.json(newSnapshot()),
      "Não foi possível conferir",
    ],
    [
      "unauthorized",
      () => new Response(null, { status: 401 }),
      "Não foi possível conferir",
    ],
  ] as const)("blocks a %s server response", async (_, make, reason) => {
    const publish = vi.fn();
    fetcher.mockResolvedValueOnce(make());
    render(
      <PublicationReview
        snapshot={newSnapshot()}
        published={published}
        publishedBaseSha={baseSha}
        unsaved={false}
        onBack={vi.fn()}
        publish={publish}
      />
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(reason);
    expect(cta()).toHaveAttribute("aria-disabled", "true");
    expect(publish).not.toHaveBeenCalled();
  });
});

it("does not compare a newer draft against the published content from an older tab", () => {
  const publish = vi.fn();
  render(
    <PublicationReview
      snapshot={newSnapshot()}
      published={published}
      publishedBaseSha={"b".repeat(40)}
      unsaved={false}
      onBack={vi.fn()}
      publish={publish}
    />
  );
  const alert = screen.getByRole("alert");
  expect(alert).toHaveTextContent("recarregue o painel");
  expect(alert).toHaveFocus();
  expect(screen.queryByText("Draft English title")).not.toBeInTheDocument();
  expect(cta()).toHaveAttribute("aria-disabled", "true");
  fireEvent.click(cta());
  expect(fetcher).not.toHaveBeenCalled();
  expect(publish).not.toHaveBeenCalled();
});
