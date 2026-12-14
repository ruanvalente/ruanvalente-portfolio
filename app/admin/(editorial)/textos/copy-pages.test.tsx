import { render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { readPublishedCopy } from "@/lib/published-copy";
import CopyPage from "./page";
import CopyPreviewPage from "./previa/page";

const { owner, config, read, enabled } = vi.hoisted(() => ({
  owner: vi.fn(),
  config: vi.fn(),
  read: vi.fn(),
  enabled: vi.fn(),
}));

vi.mock("@/lib/admin/access", () => ({ requireAdminOwner: owner }));
vi.mock("@/lib/admin/draft/store", () => ({ draftConfig: config }));
vi.mock("@/lib/admin/copy/drafts", () => ({ readCopyDraft: read }));
vi.mock("@/lib/admin/copy/publication", () => ({
  copyChanged: () => true,
}));
vi.mock("@/lib/admin/publish/github", () => ({ publisherConfig: enabled }));

const baseSha = "a".repeat(40);
const revision = "35e5844d-5552-49d5-b8ea-0080e4c5ff9b";
const preview = (params: Record<string, string | string[] | undefined>) =>
  CopyPreviewPage({ searchParams: Promise.resolve(params) });

beforeEach(() => {
  owner.mockReset().mockResolvedValue(undefined);
  config.mockReset().mockReturnValue({ baseSha, token: "test-only" });
  read
    .mockReset()
    .mockResolvedValue({ revision, baseSha, copy: readPublishedCopy() });
  enabled.mockReset().mockReturnValue({});
});

it("denies unauthorized access before reading any draft configuration", async () => {
  owner.mockRejectedValue(new Error("not-owner"));
  await expect(CopyPage()).rejects.toThrow("not-owner");
  await expect(preview({ revision })).rejects.toThrow("not-owner");
  expect(config).not.toHaveBeenCalled();
  expect(read).not.toHaveBeenCalled();
});

it("shows the protected editor or the unavailable state", async () => {
  const live = render(await CopyPage());
  expect(
    screen.getByRole("heading", { name: "Textos e contato" })
  ).toBeVisible();
  expect(screen.getByLabelText("Seção dos textos")).toBeVisible();
  live.unmount();
  config.mockReturnValue(null);
  render(await CopyPage());
  expect(screen.getByRole("status")).toHaveTextContent("não está disponível");
});

it("renders the requested language but disables contact actions inside the private preview", async () => {
  const copy = structuredClone(readPublishedCopy());
  copy.strings.en["contact.subtitle"] = "Private QA contact";
  copy.contact.email = "private@example.test";
  read.mockResolvedValue({ revision, baseSha, copy });
  render(await preview({ revision, lang: "en" }));
  expect(screen.getByRole("link", { name: "EN" })).toHaveAttribute(
    "aria-current",
    "page"
  );
  expect(screen.getByText("Private QA contact")).toBeInTheDocument();
  expect(
    screen.getByRole("button", {
      name: copy.strings.en["contact.form.openMail"],
    })
  ).toBeDisabled();
  expect(
    screen.queryByRole("link", { name: /private@example.test/ })
  ).toBeNull();
  expect(
    screen.getByRole("button", { name: "Criar PR para revisão" })
  ).toBeDisabled();
});

it("does not serve an older or unavailable revision", async () => {
  const rendered = render(
    await preview({ revision: "99999999-9999-4999-8999-999999999999" })
  );
  expect(screen.getByRole("status")).toHaveTextContent(
    "Esta revisão não está disponível"
  );
  rendered.unmount();
  read.mockRejectedValue(new Error("offline"));
  render(await preview({ revision }));
  expect(screen.getByRole("status")).toHaveTextContent(
    "Esta revisão não está disponível"
  );
});
