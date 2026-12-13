import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { EditorialStatusBadge } from "./editorial-status-badge";

it("labels the three editorial states in text", () => {
  render(
    <>
      <EditorialStatusBadge status="draft" />
      <EditorialStatusBadge status="published" />
      <EditorialStatusBadge status="private" />
    </>
  );
  for (const label of ["Rascunho", "Publicado", "Privada"]) {
    expect(screen.getByText(label, { exact: true })).toBeVisible();
  }
});
