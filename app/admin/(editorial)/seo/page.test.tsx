import { render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import published from "@/content/seo.json";
import SeoPage from "./page";
import SeoPreview from "./previa/page";

vi.mock("server-only", () => ({}));
const m = vi.hoisted(() => ({
  requireOwner: vi.fn(),
  config: vi.fn(),
  read: vi.fn(),
  review: vi.fn(),
  publisher: vi.fn(),
}));
vi.mock("@/lib/admin/access", () => ({ requireAdminOwner: m.requireOwner }));
vi.mock("@/lib/admin/draft/store", () => ({ draftConfig: m.config }));
vi.mock("@/lib/admin/seo/drafts", () => ({
  readSeoDraft: m.read,
  reviewSeoDraft: m.review,
}));
vi.mock("@/lib/admin/publish/github", () => ({ publisherConfig: m.publisher }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
  usePathname: () => "/admin/seo",
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));
const baseSha = "a".repeat(40);
const revision = "c20bbb24-16ce-4d3e-9700-64c083286820";
const current = { baseSha, revision, content: published, images: {} };
const query = (searchParams: Record<string, string>) => ({
  searchParams: Promise.resolve(searchParams),
});

beforeEach(() => {
  vi.resetAllMocks();
  m.config.mockReturnValue({ baseSha, token: "fixture" });
  m.read.mockResolvedValue(current);
  m.publisher.mockReturnValue({});
  m.review.mockReturnValue({ content: published, images: [] });
});

it("authorizes the owner before reading a private draft; reports unavailable storage", async () => {
  m.requireOwner.mockRejectedValueOnce(new Error("login"));
  await expect(SeoPage()).rejects.toThrow("login");
  expect(m.read).not.toHaveBeenCalled();
  m.read.mockRejectedValueOnce(new Error("offline"));
  render(await SeoPage());
  expect(screen.getByRole("status")).toHaveTextContent(/não está disponível/);
});

it("opens the editor from the SEO menu", async () => {
  render(await SeoPage());
  expect(screen.getByRole("heading", { name: "SEO" })).toBeVisible();
  expect(screen.getByLabelText("Título da página")).toHaveValue(
    published["pt-BR"].title
  );
  expect(m.requireOwner).toHaveBeenCalled();
});

it("rejects malformed revisions, reads only saved revisions and refuses stale publication", async () => {
  await expect(SeoPreview(query({ revision: "wrong" }))).rejects.toThrow(
    "NOT_FOUND"
  );
  expect(m.read).not.toHaveBeenCalled();
  await expect(
    SeoPreview(query({ revision: "a".repeat(8) + revision.slice(8) }))
  ).rejects.toThrow("NOT_FOUND");
  m.read.mockResolvedValueOnce({ ...current, baseSha: "b".repeat(40) });
  render(await SeoPreview(query({ revision, lang: "en" })));
  expect(
    screen.getByRole("heading", { name: published.en.title })
  ).toBeVisible();
  expect(screen.getByRole("img")).toHaveAttribute(
    "src",
    published.en.image ?? "/opengraph-image"
  );
  expect(
    screen.queryByRole("button", { name: "Criar PR para revisão" })
  ).toBeNull();
});
it("shows normalized private images only from the matching saved snapshot", async () => {
  const path = `/portfolio-og-${"a".repeat(32)}.webp`;
  m.read.mockResolvedValueOnce({
    ...current,
    content: {
      ...published,
      "pt-BR": { ...published["pt-BR"], alt: "Arte de QA", image: path },
    },
    images: { "pt-BR": { path, base64: "c3ludGhldGlj" } },
  });
  render(await SeoPreview(query({ revision })));
  expect(screen.getByRole("img", { name: "Arte de QA" })).toHaveAttribute(
    "src",
    "data:image/webp;base64,c3ludGhldGlj"
  );
  expect(
    screen.getByRole("button", { name: "Criar PR para revisão" })
  ).toBeDisabled();
});
