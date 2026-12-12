import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import type React from "react";

import { Header } from "@/components/shared/header";
import { LanguageProvider } from "@/context/language-context";
import { ThemeProvider } from "@/context/theme-context";
import type { Language } from "@/types";

function renderHeader(lang: Language = "en") {
  return render(
    <ThemeProvider initialTheme="dark">
      <LanguageProvider initialLanguage={lang}>
        <Header />
      </LanguageProvider>
    </ThemeProvider>
  );
}

describe("Header mobile menu", () => {
  it("removes the localized contact link from navigation when the panel closes", async () => {
    const user = userEvent.setup();
    renderHeader("pt-BR");

    const toggle = screen.getByRole("button", { name: "Abrir menu" });
    const panel = document.getElementById(
      toggle.getAttribute("aria-controls")!
    );

    expect(panel).toHaveAttribute("inert");
    await user.click(toggle);

    expect(panel).not.toHaveAttribute("inert");
    expect(
      within(panel!).getByRole("link", { name: "Contato" })
    ).toHaveAttribute("href", "#contact");

    await user.keyboard("{Escape}");

    expect(panel).toHaveAttribute("inert");
    expect(
      within(panel!).queryByRole("link", { name: "Contato" })
    ).not.toBeInTheDocument();
    expect(toggle).toHaveFocus();
  });

  it("opens the menu from the toggle button", async () => {
    const user = userEvent.setup();
    renderHeader();

    const toggle = screen.getByRole("button", { name: "Open menu" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.queryByRole("navigation", { name: "Mobile navigation" })
    ).not.toBeInTheDocument();

    await user.click(toggle);

    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(toggle).toHaveAccessibleName("Close menu");
    expect(
      screen.getByRole("navigation", { name: "Mobile navigation" })
    ).toBeInTheDocument();
  });

  it("closes the menu from the toggle button", async () => {
    const user = userEvent.setup();
    renderHeader();

    const toggle = screen.getByRole("button", { name: "Open menu" });
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");

    await user.click(toggle);

    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveAccessibleName("Open menu");
  });

  it("closes the menu with Escape and returns focus to the toggle", async () => {
    const user = userEvent.setup();
    renderHeader();

    const toggle = screen.getByRole("button", { name: "Open menu" });
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");

    fireEvent.keyDown(document, { key: "Escape" });

    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveFocus();
  });
});
