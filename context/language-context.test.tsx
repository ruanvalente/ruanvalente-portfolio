import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LanguageProvider, useLanguage } from "@/context/language-context";

function Probe() {
  const { language, t } = useLanguage();
  return (
    <div>
      <span data-testid="lang">{language}</span>
      <span data-testid="hello">{t("hero.hello")}</span>
      <span data-testid="missing">{t("missing.key")}</span>
    </div>
  );
}

describe("LanguageProvider", () => {
  it("uses the server-provided language and translates its keys", () => {
    const { rerender } = render(
      <LanguageProvider initialLanguage="pt-BR">
        <Probe />
      </LanguageProvider>
    );
    expect(screen.getByTestId("lang")).toHaveTextContent("pt-BR");
    expect(screen.getByTestId("hello")).toHaveTextContent("Olá, eu sou");

    rerender(
      <LanguageProvider initialLanguage="en">
        <Probe />
      </LanguageProvider>
    );
    expect(screen.getByTestId("lang")).toHaveTextContent("en");
    expect(screen.getByTestId("hello")).toHaveTextContent("Hello, I'm");
    expect(screen.getByTestId("missing")).toHaveTextContent("missing.key");
  });
});
