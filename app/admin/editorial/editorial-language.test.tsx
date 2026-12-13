import { useState } from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";

import type { Language } from "@/types";

import { EditorialLanguage } from "./editorial-language";

function LanguageExample() {
  const [language, setLanguage] = useState<Language>("pt-BR");

  return (
    <EditorialLanguage
      language={language}
      complete={{ "pt-BR": true, en: false }}
      onChange={setLanguage}
    />
  );
}

it("exposes translation readiness and changes only the selected language", async () => {
  const user = userEvent.setup();
  render(<LanguageExample />);
  const group = screen.getByRole("group", { name: "Idioma do texto" });
  const pt = within(group).getByRole("radio", { name: "PT-BR Completa" });
  const en = within(group).getByRole("radio", { name: "EN Pendente" });

  expect(pt).toBeChecked();
  expect(en).not.toBeChecked();

  await user.click(en);
  expect(pt).not.toBeChecked();
  expect(en).toBeChecked();

  await user.click(pt);
  expect(pt).toBeChecked();
  expect(en).not.toBeChecked();
});
