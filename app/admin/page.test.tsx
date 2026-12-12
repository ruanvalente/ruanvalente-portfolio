import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import AdminPage from "./page";

const stubs = vi.hoisted(() => ({ readAdminAccess: vi.fn() }));
vi.mock("@/lib/admin/access", () => stubs);
vi.mock("next/navigation", () => ({
  notFound() {
    throw new Error("Not Found");
  },
  redirect(path: string) {
    throw new Error(`Redirect: ${path}`);
  },
}));

beforeEach(() => stubs.readAdminAccess.mockReset());

describe("admin page", () => {
  it("hides the route without configuration", async () => {
    stubs.readAdminAccess.mockResolvedValue("unavailable");
    await expect(
      AdminPage({ searchParams: Promise.resolve({}) })
    ).rejects.toThrow("Not Found");
  });

  it("shows sign-in and only shows generic error text", async () => {
    stubs.readAdminAccess.mockResolvedValue("guest");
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
    stubs.readAdminAccess.mockResolvedValue("guest");
    render(
      await AdminPage({
        searchParams: Promise.resolve({ error: "AccessDenied" }),
      })
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Esta conta GitHub não tem acesso ao painel."
    );
  });

  it("redirects the owner to the available editorial section", async () => {
    stubs.readAdminAccess.mockResolvedValue("owner");
    await expect(
      AdminPage({ searchParams: Promise.resolve({}) })
    ).rejects.toThrow("Redirect: /admin/experiencias");
  });
});
