import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import ResumesPage from "./page";

const { owner, config, read, publisher } = vi.hoisted(() => ({
  owner: vi.fn(),
  config: vi.fn(),
  read: vi.fn(),
  publisher: vi.fn(),
}));
vi.mock("@/lib/admin/access", () => ({ requireAdminOwner: owner }));
vi.mock("@/lib/admin/draft/store", () => ({ draftConfig: config }));
vi.mock("@/lib/admin/resumes/store", () => ({ readResumeSnapshot: read }));
vi.mock("@/lib/admin/publish/github", () => ({ publisherConfig: publisher }));

const baseSha = "a".repeat(40);
const revision = "35e5844d-5552-49d5-b8ea-0080e4c5ff9b";
const initial = (locale: string) => ({
  locale,
  baseSha,
  revision: null,
  size: null,
});
const stored = (locale: string) => ({
  ...initial(locale),
  revision,
  size: 500,
});
const pdf = () =>
  new File(["synthetic"], "fixture.pdf", { type: "application/pdf" });

beforeEach(() => {
  vi.resetAllMocks();
  owner.mockResolvedValue(undefined);
  config.mockReturnValue({ baseSha });
  read.mockImplementation(async (_, locale) => initial(locale));
  publisher.mockReturnValue({});
});
afterEach(() => vi.unstubAllGlobals());

it("authorizes the owner before reading private storage and reports unavailable storage", async () => {
  owner.mockRejectedValueOnce(new Error("not-owner"));
  await expect(ResumesPage()).rejects.toThrow("not-owner");
  expect(config).not.toHaveBeenCalled();
  config.mockReturnValueOnce(null);
  const view = render(await ResumesPage());
  expect(screen.getByRole("status")).toHaveTextContent(/não está disponível/);
  view.unmount();
  read.mockRejectedValueOnce(new Error("private"));
  render(await ResumesPage());
  expect(screen.getByRole("status")).toHaveTextContent(/não está disponível/);
});

it("updates and discards only the selected language without altering the published links", async () => {
  const user = userEvent.setup();
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(Response.json(stored("en")))
    .mockResolvedValueOnce(Response.json({ ...initial("en"), revision }));
  vi.stubGlobal("fetch", fetch);
  render(await ResumesPage());
  const en = within(screen.getByRole("region", { name: "Currículo EN" }));
  const pt = within(screen.getByRole("region", { name: "Currículo PT-BR" }));
  expect(
    en.getByRole("link", { name: "Baixar PDF publicado (EN)" })
  ).toHaveAttribute("href", "/ruanvalente-resume-en.pdf");
  expect(
    pt.getByRole("link", { name: "Baixar PDF publicado (PT-BR)" })
  ).toHaveAttribute("href", "/ruanvalente-resume.pdf");
  await user.upload(en.getByLabelText("Novo PDF (EN)"), pdf());
  await user.click(en.getByRole("button", { name: "Salvar rascunho (EN)" }));
  expect(
    await en.findByRole("link", { name: "Baixar rascunho privado (EN)" })
  ).toHaveAttribute(
    "href",
    `/api/admin/drafts/resumes/en?revision=${revision}`
  );
  expect(
    pt.queryByRole("link", { name: /rascunho privado/ })
  ).not.toBeInTheDocument();
  expect(
    en.getByRole("button", { name: "Criar PR para revisão" })
  ).toBeDisabled();
  await user.click(en.getByRole("button", { name: "Descartar rascunho (EN)" }));
  expect(await en.findByRole("status")).toHaveTextContent(
    "Publicado · sem rascunho"
  );
  expect(fetch).toHaveBeenNthCalledWith(
    1,
    "/api/admin/drafts/resumes/en",
    expect.objectContaining({ method: "PUT", body: expect.any(File) })
  );
  expect(fetch).toHaveBeenNthCalledWith(
    2,
    "/api/admin/drafts/resumes/en",
    expect.objectContaining({
      method: "DELETE",
      headers: new Headers({
        "x-resume-base": baseSha,
        "x-resume-revision": revision,
      }),
    })
  );
});

it("explains stale drafts and does not allow their publication", async () => {
  read.mockResolvedValueOnce({ ...stored("pt-BR"), baseSha: "b".repeat(40) });
  render(await ResumesPage());
  const pt = within(screen.getByRole("region", { name: "Currículo PT-BR" }));
  expect(pt.getByText(/A base publicada mudou/)).toBeVisible();
  expect(
    pt.queryByRole("button", { name: "Criar PR para revisão" })
  ).not.toBeInTheDocument();
});

it("reports upload errors without clearing the selection or showing an unverified draft", async () => {
  const user = userEvent.setup();
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(Response.json({ status: "size" }, { status: 413 }))
  );
  render(await ResumesPage());
  const pt = within(screen.getByRole("region", { name: "Currículo PT-BR" }));
  await user.upload(pt.getByLabelText("Novo PDF (PT-BR)"), pdf());
  await user.click(pt.getByRole("button", { name: "Salvar rascunho (PT-BR)" }));
  expect(await pt.findByRole("alert")).toHaveTextContent(
    "O PDF deve ter até 3 MiB."
  );
  expect(
    pt.getByRole("button", { name: "Salvar rascunho (PT-BR)" })
  ).toBeEnabled();
  expect(
    pt.queryByRole("link", { name: /rascunho privado/ })
  ).not.toBeInTheDocument();
});
