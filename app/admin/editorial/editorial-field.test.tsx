import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { EditorialField } from "./editorial-field";

it("associates the label, help and error with the field and clears resolved errors", () => {
  const field = (error?: string) => (
    <EditorialField label="Cargo" hint="Informe o nome do cargo." error={error}>
      {(control) => <input {...control} />}
    </EditorialField>
  );
  const { rerender } = render(field("Confira o cargo."));
  const input = screen.getByRole("textbox", { name: "Cargo" });

  expect(input).toHaveAttribute("aria-invalid", "true");
  expect(input).toHaveAccessibleDescription(
    "Informe o nome do cargo. Erro: Confira o cargo."
  );

  rerender(field());
  expect(input).not.toHaveAttribute("aria-invalid");
  expect(input).toHaveAccessibleDescription("Informe o nome do cargo.");
});

it("gives repeated fields distinct associations without empty descriptions", () => {
  render(
    <>
      <EditorialField label="Cargo">
        {(control) => <input {...control} />}
      </EditorialField>
      <EditorialField label="Cargo">
        {(control) => <textarea {...control} />}
      </EditorialField>
    </>
  );
  const [input, textarea] = screen.getAllByRole("textbox", { name: "Cargo" });

  expect(input.id).not.toBe(textarea.id);
  expect(input).not.toHaveAttribute("aria-describedby");
});
