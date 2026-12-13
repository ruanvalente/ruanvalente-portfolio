import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DraftSnapshot } from "@/lib/admin/draft/contract";
import { publishedExperienceDraft } from "@/lib/experiences";

import PreviewPage from "./page";

const { guard, draftConfig, readDraft } = vi.hoisted(() => ({
  guard: vi.fn(),
  draftConfig: vi.fn(),
  readDraft: vi.fn(),
}));

vi.mock("@/lib/admin/access", () => ({ requireAdminOwner: guard }));
vi.mock("@/lib/admin/draft/store", () => ({ draftConfig, readDraft }));

const base = "b".repeat(40);
const revision = "a".repeat(36);
const snapshot = (): DraftSnapshot => ({
  revision,
  baseSha: base,
  persisted: true,
  updatedAt: "2026-12-13T16:00:00Z",
  content: structuredClone(publishedExperienceDraft()),
});
const request = (query = { base, revision }) => ({
  searchParams: Promise.resolve(query),
});

beforeEach(() => {
  vi.resetAllMocks();
  draftConfig.mockReturnValue({ baseSha: base, token: "fixture" });
  readDraft.mockResolvedValue(snapshot());
});

describe("private experience preview", () => {
  it("checks the authenticated owner before reading any draft data", async () => {
    guard.mockRejectedValue(new Error("access denied"));
    await expect(PreviewPage(request())).rejects.toThrow("access denied");
    expect(draftConfig).not.toHaveBeenCalled();
    expect(readDraft).not.toHaveBeenCalled();
  });

  it.each([
    { base: "c".repeat(40), revision },
    { base, revision: "b".repeat(36) },
    { base, revision: [revision, revision] },
  ])(
    "does not render another version when the requested one does not match",
    async (query) => {
      render(await PreviewPage({ searchParams: Promise.resolve(query) }));
      expect(
        screen.getByText("Esta revisão não está mais disponível.")
      ).toBeVisible();
      expect(screen.queryByText("Compass UOL")).not.toBeInTheDocument();
    }
  );

  it("reports missing translations instead of borrowing a published one", async () => {
    const draft = snapshot();
    draft.content.experiences[0].translations.en.title = "";
    readDraft.mockResolvedValue(draft);
    render(
      await PreviewPage({
        searchParams: Promise.resolve({
          base,
          revision,
          lang: "en",
          theme: "dark",
        }),
      })
    );
    expect(screen.getByRole("main")).toHaveAttribute("data-theme", "dark");
    expect(screen.getByText("Compass UOL: cargo")).toBeVisible();
    expect(
      screen.queryByText("Mid-level Frontend Developer")
    ).not.toBeInTheDocument();
  });

  it("renders no private entries or fallback cards if every entry is hidden", async () => {
    const draft = snapshot();
    draft.content.experiences.forEach((entry) => (entry.hidden = true));
    readDraft.mockResolvedValue(draft);
    render(await PreviewPage(request()));
    expect(
      screen.getByText("Nenhuma experiência visível nesta revisão.")
    ).toBeVisible();
    expect(screen.queryByText("Compass UOL")).not.toBeInTheDocument();
  });

  it("does not substitute the public portfolio when draft storage fails", async () => {
    readDraft.mockRejectedValue(new Error("storage failure"));
    render(await PreviewPage(request()));
    expect(
      screen.getByText(/Não foi possível carregar a prévia/)
    ).toBeVisible();
    expect(screen.queryByText("Compass UOL")).not.toBeInTheDocument();
  });
});
