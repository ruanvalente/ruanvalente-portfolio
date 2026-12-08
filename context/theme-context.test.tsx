import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";

import { ThemeToggle } from "@/components/ui/theme-toggle";
import { LanguageProvider } from "@/context/language-context";
import { ThemeProvider, useTheme } from "@/context/theme-context";
import { getTheme, type Theme } from "@/lib/theme";

function ThemeProbe() {
  const { theme } = useTheme();

  return (
    <>
      <ThemeToggle />
      <span data-testid="theme">{theme}</span>
    </>
  );
}

function renderWithTheme(
  initialLanguage: "en" | "pt-BR" = "en",
  initialTheme: Theme = "system"
) {
  return render(
    <LanguageProvider initialLanguage={initialLanguage}>
      <ThemeProvider initialTheme={initialTheme}>
        <ThemeProbe />
      </ThemeProvider>
    </LanguageProvider>
  );
}

describe("theme preference", () => {
  beforeEach(() => {
    document.cookie = "theme=; path=/; max-age=0";
    document
      .querySelectorAll('meta[name="theme-color"]')
      .forEach((meta) => meta.remove());
    document.documentElement.dataset.theme = "system";
    document.documentElement.style.removeProperty("color-scheme");
  });

  it("defaults to system and accepts only supported preferences", () => {
    expect(getTheme()).toBe("system");
    expect(getTheme("system")).toBe("system");
    expect(getTheme("light")).toBe("light");
    expect(getTheme("dark")).toBe("dark");
    expect(getTheme("unknown")).toBe("system");
  });

  it("selects a theme, updates the page, and persists the preference", async () => {
    const user = userEvent.setup();
    renderWithTheme();

    expect(screen.getByTestId("theme")).toHaveTextContent("system");
    await user.click(screen.getByRole("button", { name: "Choose theme" }));
    expect(
      screen.getByRole("menuitemradio", { name: "System" })
    ).toHaveAttribute("aria-checked", "true");
    await user.click(screen.getByRole("menuitemradio", { name: "Light" }));

    expect(screen.getByTestId("theme")).toHaveTextContent("light");
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
    expect(document.cookie).toContain("theme=light");
    expect(document.querySelectorAll('meta[name="theme-color"]')).toHaveLength(
      1
    );
    expect(document.querySelector('meta[name="theme-color"]')).toHaveAttribute(
      "content",
      "#faf8f5"
    );
  });

  it("translates all theme choices", async () => {
    const user = userEvent.setup();
    renderWithTheme("pt-BR");

    await user.click(screen.getByRole("button", { name: "Escolher tema" }));
    expect(
      screen.getByRole("menuitemradio", { name: "Sistema" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("menuitemradio", { name: "Claro" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("menuitemradio", { name: "Escuro" })
    ).toBeInTheDocument();
  });
});
