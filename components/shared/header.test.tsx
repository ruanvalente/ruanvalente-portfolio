import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Header } from "@/components/shared/header";
import { LanguageProvider } from "@/context/language-context";
import { ThemeProvider } from "@/context/theme-context";

describe("Header language toggle", () => {
  function renderHeader() {
    return render(
      <ThemeProvider initialTheme="system">
        <LanguageProvider initialLanguage="en">
          <Header />
        </LanguageProvider>
      </ThemeProvider>
    );
  }

  it("changes language from the mobile menu", async () => {
    const user = userEvent.setup();
    renderHeader();

    await user.click(screen.getByRole("button", { name: "Open menu" }));
    const mobileMenu = within(document.getElementById("mobile-menu")!);

    await user.click(
      mobileMenu.getByRole("button", { name: "Change language" })
    );
    await user.click(
      await screen.findByRole("menuitem", { name: /Portuguese/ })
    );

    expect(document.cookie).toContain("language=pt-BR");
    expect(document.getElementById("mobile-menu")).toHaveAttribute(
      "aria-hidden",
      "false"
    );
  });

  it("changes theme from the mobile menu", async () => {
    const user = userEvent.setup();
    renderHeader();

    await user.click(screen.getByRole("button", { name: "Open menu" }));
    const mobileMenu = within(document.getElementById("mobile-menu")!);
    await user.click(mobileMenu.getByRole("button", { name: "Choose theme" }));
    await user.click(
      await screen.findByRole("menuitemradio", { name: "Light" })
    );

    expect(document.cookie).toContain("theme=light");
    expect(document.getElementById("mobile-menu")).toHaveAttribute(
      "aria-hidden",
      "false"
    );
  });

  it("scrolls to a section before closing the mobile menu", async () => {
    const user = userEvent.setup();
    const target = document.createElement("section");
    const scrollIntoView = vi.fn();
    target.id = "contact";
    target.scrollIntoView = scrollIntoView;
    document.body.append(target);

    renderHeader();
    await user.click(screen.getByRole("button", { name: "Open menu" }));
    await user.click(
      within(document.getElementById("mobile-menu")!).getByRole("link", {
        name: "Contact",
      })
    );

    expect(window.location.hash).toBe("#contact");
    await waitFor(() =>
      expect(scrollIntoView).toHaveBeenCalledWith({
        behavior: "auto",
        block: "start",
      })
    );
    expect(document.getElementById("mobile-menu")).toHaveAttribute(
      "aria-hidden",
      "true"
    );

    target.remove();
    window.history.replaceState(null, "", window.location.pathname);
  });
});
