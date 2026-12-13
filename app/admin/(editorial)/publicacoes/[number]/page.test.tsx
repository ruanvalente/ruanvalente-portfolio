import { render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import PublicationDetails from "./page";

const mocks = vi.hoisted(() => ({
  requireOwner: vi.fn(),
  load: vi.fn(),
  notFound: vi.fn(),
}));

vi.mock("@/lib/admin/access", () => ({
  requireAdminOwner: mocks.requireOwner,
}));
vi.mock("@/lib/admin/publish/status/publication-details", () => ({
  loadPublicationDetails: mocks.load,
}));
vi.mock("next/navigation", () => ({
  notFound: mocks.notFound,
  useRouter: () => ({ refresh: vi.fn() }),
}));

beforeEach(() => {
  mocks.requireOwner.mockReset().mockResolvedValue(undefined);
  mocks.load.mockReset();
  mocks.notFound.mockReset().mockImplementation(() => {
    throw new Error("not found");
  });
});

const open = () =>
  PublicationDetails({ params: Promise.resolve({ number: "71" }) });
const record = {
  revision: "abcdef1234",
  recordedAt: "2026-12-13T21:00:00.000Z",
};

it("does not read private details before authorization", async () => {
  mocks.requireOwner.mockRejectedValueOnce(new Error("no owner session"));
  await expect(open()).rejects.toThrow("no owner session");
  expect(mocks.load).not.toHaveBeenCalled();
});

it("returns not found for invalid or unverified PRs", async () => {
  mocks.load.mockResolvedValueOnce(null);
  await expect(open()).rejects.toThrow("not found");
  expect(mocks.load).toHaveBeenCalledWith("71");
});

it("renders unavailable status and last saved revision without an unverified link", async () => {
  mocks.load.mockResolvedValueOnce({
    number: 71,
    record,
    status: { kind: "unavailable" },
  });
  render(await open());
  expect(screen.getByText(/não foi possível confirmar este PR/i)).toBeVisible();
  expect(screen.getByText("abcdef12")).toBeVisible();
  expect(
    screen.queryByRole("link", { name: /Abrir PR no GitHub/ })
  ).not.toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Atualizar status" })
  ).toBeVisible();
});
