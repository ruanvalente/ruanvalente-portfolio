import { fireEvent, render, screen } from "@testing-library/react";
import { NextRequest } from "next/server";
import { afterEach, expect, it } from "vitest";

import { LanguageToggle } from "@/components/ui/language-toggle";
import { LanguageProvider } from "@/context/language-context";
import { LANGUAGE_HEADER } from "@/lib/locale";
import { proxy } from "../proxy";

afterEach(() => window.history.replaceState(null, "", "/"));

it.each([
  ["/", "en", "pt-BR"],
  ["/pt-br", "pt-BR", "en"],
])(
  "uses %s rather than an old cookie or incoming header",
  (path, language, stale) => {
    const response = proxy(
      new NextRequest(`https://example.test${path}`, {
        headers: { cookie: `language=${stale}`, [LANGUAGE_HEADER]: stale },
      })
    );
    expect(
      response.headers.get(`x-middleware-request-${LANGUAGE_HEADER}`)
    ).toBe(language);
    expect(response.headers.has(LANGUAGE_HEADER)).toBe(false);
  }
);

it("links back to English and carries the current section on activation", () => {
  render(
    <LanguageProvider initialLanguage="pt-BR">
      <LanguageToggle />
    </LanguageProvider>
  );
  const link = screen.getByRole("link", { name: /inglês/i });
  expect(link).toHaveAttribute("href", "/");
  expect(link).toHaveAttribute("hreflang", "en");

  window.history.replaceState(null, "", "/pt-br#experience");
  link.addEventListener("click", (event) => event.preventDefault());
  fireEvent.click(link);
  expect(link).toHaveAttribute("href", "/#experience");
});
