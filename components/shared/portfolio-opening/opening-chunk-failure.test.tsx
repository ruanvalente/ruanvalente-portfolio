import { render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { PortfolioOpening } from "./portfolio-opening";

vi.mock("./opening-panel", () => {
  throw new Error("Opening media module unavailable");
});

it("releases the first-paint cover if the opening module cannot load", async () => {
  const { container } = render(
    <div data-home-hero data-opening-boot>
      <h1>Home</h1>
      <PortfolioOpening lang="en" />
    </div>
  );

  await waitFor(() =>
    expect(container.querySelector("[data-home-hero]")).not.toHaveAttribute(
      "data-opening-boot"
    )
  );
  expect(screen.getByRole("heading", { name: "Home" })).toBeVisible();
  expect(screen.queryByRole("button", { name: "Skip opening" })).toBeNull();
});
