import { render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import source from "@/content/profile.json";
import { parseProfileContent } from "@/lib/profile-content";

import ProfilePage from "./page";
import ProfilePreview from "./previa/page";

const deps = vi.hoisted(() => ({
  owner: vi.fn(),
  store: vi.fn(),
  read: vi.fn(),
  publisher: vi.fn(),
}));

vi.mock("@/lib/admin/access", () => ({ requireAdminOwner: deps.owner }));
vi.mock("@/lib/admin/draft/store", () => ({ draftConfig: deps.store }));
vi.mock("@/lib/admin/profile/drafts", () => ({ readProfileDraft: deps.read }));
vi.mock("@/lib/admin/publish/github", () => ({
  publisherConfig: deps.publisher,
}));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("not found");
  },
}));

const baseSha = "a".repeat(40);
const revision = "b".repeat(36);
const stored = {
  profile: parseProfileContent(source),
  revision,
  baseSha,
  portrait: null,
};
const preview = (query: { revision?: string; lang?: string }) =>
  ProfilePreview({ searchParams: Promise.resolve(query) });

beforeEach(() => {
  deps.owner.mockReset().mockResolvedValue(undefined);
  deps.store.mockReset().mockReturnValue({ token: "fixture", baseSha });
  deps.read.mockReset().mockResolvedValue(stored);
  deps.publisher.mockReset().mockReturnValue({ configured: true });
});

it("does not look at a private snapshot before owner authorization", async () => {
  deps.owner.mockRejectedValueOnce(new Error("not signed in"));
  await expect(ProfilePage()).rejects.toThrow("not signed in");
  expect(deps.read).not.toHaveBeenCalled();
});

it("renders the private editor and explains a storage outage", async () => {
  const page = render(await ProfilePage());
  expect(screen.getByRole("heading", { name: "Perfil e foto" })).toBeVisible();
  expect(screen.getByLabelText("Título profissional")).toHaveValue(
    "Engenheiro de Software"
  );
  deps.read.mockRejectedValueOnce(new Error("fixture"));
  page.rerender(await ProfilePage());
  expect(screen.getByRole("status")).toHaveTextContent("não está disponível");
});

it("refuses to substitute another draft for a mismatched private preview", async () => {
  await expect(preview({ revision: "c".repeat(36) })).rejects.toThrow(
    "not found"
  );
  await expect(preview({})).rejects.toThrow("not found");
});

it("shows the photo, alt and the exact localized review without automatically publishing", async () => {
  render(await preview({ revision, lang: "en" }));
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
    "Software Engineer"
  );
  expect(screen.getByText("Portrait of Ruan Valente")).toBeVisible();
  expect(
    screen.getByRole("img", { name: "Portrait of Ruan Valente" })
  ).toBeVisible();
  expect(screen.getByRole("button", { name: /Criar PR/ })).toBeDisabled();
});

it("blocks the publication button if one translation is incomplete", async () => {
  const draft = structuredClone(stored);
  draft.profile.translations.en.portraitAlt = "";
  deps.read.mockResolvedValueOnce(draft);
  render(await preview({ revision }));
  expect(screen.getByText(/Complete os textos em PT-BR e EN/)).toBeVisible();
  expect(
    screen.queryByRole("button", { name: /Criar PR/ })
  ).not.toBeInTheDocument();
});
