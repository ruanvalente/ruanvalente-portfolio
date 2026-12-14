import { render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { projectCatalogFixture } from "@/test/fixtures/project-catalog";
import ProjectsPage from "./page";
import ProjectsPreviewPage from "./previa/page";

const { owner, config, read, enabled } = vi.hoisted(() => ({
  owner: vi.fn(),
  config: vi.fn(),
  read: vi.fn(),
  enabled: vi.fn(),
}));

vi.mock("@/lib/admin/access", () => ({ requireAdminOwner: owner }));
vi.mock("@/lib/admin/draft/store", () => ({ draftConfig: config }));
vi.mock("@/lib/admin/projects/drafts", () => ({ readProjectDraft: read }));
vi.mock("@/lib/admin/projects/publication", () => ({
  projectsChanged: () => true,
}));
vi.mock("@/lib/admin/publish/github", () => ({ publisherConfig: enabled }));

const baseSha = "a".repeat(40);
const revision = "35e5844d-5552-49d5-b8ea-0080e4c5ff9b";
const preview = (params: Record<string, string | string[] | undefined>) =>
  ProjectsPreviewPage({ searchParams: Promise.resolve(params) });

beforeEach(() => {
  owner.mockReset().mockResolvedValue(undefined);
  config.mockReset().mockReturnValue({ baseSha, token: "test-only" });
  read
    .mockReset()
    .mockResolvedValue({ revision, baseSha, catalog: projectCatalogFixture() });
  enabled.mockReset().mockReturnValue({});
});

it("denies unauthorized access before reading any draft configuration", async () => {
  owner.mockRejectedValue(new Error("not-owner"));
  await expect(ProjectsPage()).rejects.toThrow("not-owner");
  await expect(preview({ revision })).rejects.toThrow("not-owner");
  expect(config).not.toHaveBeenCalled();
  expect(read).not.toHaveBeenCalled();
});

it("shows the protected editor or the unavailable state", async () => {
  const live = render(await ProjectsPage());
  expect(screen.getByRole("heading", { name: "Projetos" })).toBeVisible();
  expect(screen.getByLabelText("Projeto selecionado")).toBeVisible();
  live.unmount();
  config.mockReturnValue(null);
  render(await ProjectsPage());
  expect(screen.getByRole("status")).toHaveTextContent("não está disponível");
});

it("renders the requested language and blocks publication with missing translations", async () => {
  const catalog = projectCatalogFixture();
  catalog.projects[0].translations["pt-BR"].description = "";
  read.mockResolvedValue({ revision, baseSha, catalog });
  render(await preview({ revision, lang: "en" }));
  expect(screen.getByRole("link", { name: "EN" })).toHaveAttribute(
    "aria-current",
    "page"
  );
  expect(
    screen.getByRole("heading", { name: "Project Catalog" })
  ).toBeVisible();
  expect(screen.getByRole("status")).toHaveTextContent("tradução pendente");
  expect(
    screen.queryByRole("button", { name: "Criar PR para revisão" })
  ).toBeNull();
});

it("never replaces the requested preview with another revision", async () => {
  render(await preview({ revision: "99999999-9999-4999-8999-999999999999" }));
  expect(screen.getByRole("status")).toHaveTextContent(
    "Esta revisão não está disponível"
  );
  expect(
    screen.queryByRole("heading", { name: "Catálogo de projetos" })
  ).toBeNull();
});
