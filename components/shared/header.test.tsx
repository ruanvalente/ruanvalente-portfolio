import copyData from "@/content/copy.json";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Header } from "@/components/shared/header";
import { LanguageProvider } from "@/context/language-context";
import { ThemeProvider } from "@/context/theme-context";

const copyLabels = copyData.strings;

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

  it("links the mobile language control to the Brazilian Portuguese route", async () => {
    const user = userEvent.setup();
    renderHeader();

    await user.click(
      screen.getByRole("button", { name: copyLabels["en"]["nav.menu"] })
    );
    const mobileMenu = within(document.getElementById("mobile-menu")!);
    expect(
      mobileMenu.getByRole("link", { name: "PT — Change language: Portuguese" })
    ).toHaveAttribute("href", "/pt-br");
  });

  it("changes theme from the mobile menu", async () => {
    const user = userEvent.setup();
    renderHeader();

    await user.click(
      screen.getByRole("button", { name: copyLabels["en"]["nav.menu"] })
    );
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
    await user.click(
      screen.getByRole("button", { name: copyLabels["en"]["nav.menu"] })
    );
    await user.click(
      within(document.getElementById("mobile-menu")!).getByRole("link", {
        name: copyLabels["en"]["nav.contact"],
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
