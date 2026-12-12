import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import AdminPage from "./page";

const stubs = vi.hoisted(() => ({
  getAdmin: vi.fn(),
  hasSession: vi.fn(),
}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/navigation", () => ({
  notFound() {
    throw new Error("Not Found");
  },
}));
vi.mock("@/lib/admin/auth", () => ({
  adminAuthForHost: stubs.getAdmin,
  hasAdminSession: stubs.hasSession,
}));

beforeEach(() => {
  stubs.getAdmin.mockReset();
  stubs.hasSession.mockReset();
});

describe("admin page", () => {
  it("hides the route without configuration", async () => {
    stubs.getAdmin.mockReturnValue(null);
    await expect(
      AdminPage({ searchParams: Promise.resolve({}) })
    ).rejects.toThrow("Not Found");
    expect(stubs.hasSession).not.toHaveBeenCalled();
  });

  it("shows sign-in and only shows generic error text", async () => {
    stubs.getAdmin.mockReturnValue({});
    stubs.hasSession.mockResolvedValue(false);
    render(
      await AdminPage({
        searchParams: Promise.resolve({ error: "private-value" }),
      })
    );
    const button = screen.getByRole("button", { name: "Entrar com GitHub" });
    expect(button.closest("form")).toHaveAttribute(
      "action",
      "/api/admin/auth/login"
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Não foi possível entrar."
    );
    expect(screen.queryByText("private-value")).not.toBeInTheDocument();
  });

  it("explains access denial without showing the account identity", async () => {
    stubs.getAdmin.mockReturnValue({});
    stubs.hasSession.mockResolvedValue(false);
    render(
      await AdminPage({
        searchParams: Promise.resolve({ error: "AccessDenied" }),
      })
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Esta conta GitHub não tem acesso ao painel."
    );
  });

  it("shows logout for the owner", async () => {
    stubs.getAdmin.mockReturnValue({});
    stubs.hasSession.mockResolvedValue(true);
    render(await AdminPage({ searchParams: Promise.resolve({}) }));
    expect(
      screen.getByRole("button", { name: "Sair" }).closest("form")
    ).toHaveAttribute("action", "/api/admin/auth/logout");
    expect(
      screen.queryByRole("button", { name: "Entrar com GitHub" })
    ).not.toBeInTheDocument();
  });
});
