import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import RouteError from "@/app/error";
import NotFound from "@/app/not-found";

it("offers a way home from a missing page", () => {
  render(<NotFound />);

  expect(screen.getByRole("heading", { name: "404" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Go back home" })).toHaveAttribute(
    "href",
    "/"
  );
});

it("tries again from the error boundary when requested", async () => {
  const error = Error("Test route failure");
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const reset = vi.fn();
  try {
    render(<RouteError error={error} reset={reset} />);

    expect(log).toHaveBeenCalledWith(error);
    expect(reset).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(reset).toHaveBeenCalledOnce();
  } finally {
    log.mockRestore();
  }
});
