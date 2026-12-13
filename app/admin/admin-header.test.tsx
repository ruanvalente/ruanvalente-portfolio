import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";

import { AdminHeader } from "./admin-header";

it("opens the mobile navigation and closes with Escape or the active item", async () => {
  const user = userEvent.setup();
  render(<AdminHeader />);
  const trigger = screen.getByRole("button", { name: "Abrir menu do painel" });
  expect(trigger).toHaveAttribute("aria-expanded", "false");
  expect(screen.queryByRole("navigation")).not.toBeInTheDocument();

  await user.click(trigger);
  const active = screen.getByRole("link", { name: "Experiências" });
  expect(active).toHaveAttribute("aria-current", "page");
  expect(active).toHaveFocus();
  expect(screen.getByRole("link", { name: "Publicações" })).toHaveAttribute(
    "href",
    "/admin/publicacoes"
  );
  await user.keyboard("{Escape}");
  expect(trigger).toHaveAttribute("aria-expanded", "false");
  expect(trigger).toHaveFocus();

  await user.click(trigger);
  await user.click(screen.getByRole("link", { name: "Experiências" }));
  expect(trigger).toHaveFocus();
  expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
});

it("renders an explicit return link in place of the menu on a child screen", () => {
  render(<AdminHeader backHref="/admin/experiencias" />);
  expect(screen.getByRole("link", { name: "Voltar" })).toHaveAttribute(
    "href",
    "/admin/experiencias"
  );
  expect(
    screen.queryByRole("button", { name: "Abrir menu do painel" })
  ).not.toBeInTheDocument();
});
