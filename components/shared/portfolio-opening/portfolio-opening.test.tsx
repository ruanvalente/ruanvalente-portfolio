import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { ThemeProvider } from "@/context/theme-context";
import { openingQuoteKey } from "@/lib/portfolio-opening";

import { OpeningPanel } from "./opening-panel";
import { PortfolioOpening } from "./portfolio-opening";

const reduced = "(prefers-reduced-motion: reduce)";
const preference = new EventTarget();
let shouldReduce: boolean;

beforeEach(() => {
  localStorage.clear();
  history.replaceState(null, "", "/");
  shouldReduce = false;
  vi.spyOn(window, "matchMedia").mockImplementation(
    (query) =>
      ({
        matches: query === reduced && shouldReduce,
        addEventListener: preference.addEventListener.bind(preference),
        removeEventListener: preference.removeEventListener.bind(preference),
      }) as unknown as MediaQueryList
  );
  vi.spyOn(window, "scrollY", "get").mockReturnValue(0);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function renderOpening(pending = true) {
  return render(
    <ThemeProvider initialTheme="dark">
      <div data-home-hero data-opening-boot={pending ? "" : undefined}>
        <h1 tabIndex={-1}>Home</h1>
        <PortfolioOpening lang="pt-BR" />
        <button type="button">Outro controle</button>
      </div>
    </ThemeProvider>
  );
}

it("shows the dark ribbon only while the first-paint gate is open and removes the gate", async () => {
  const { container } = renderOpening();
  const skip = await screen.findByRole("button", { name: "Pular abertura" });
  expect(skip).not.toHaveFocus();
  expect(container.querySelector("[data-home-hero]")).not.toHaveAttribute(
    "data-opening-boot"
  );
  expect(container.querySelector("video")).toHaveAttribute(
    "src",
    "/opening/copper-dark.mp4"
  );
  expect(screen.getByRole("link", { name: /Fonte/ })).toHaveAttribute(
    "href",
    expect.stringMatching(/^https:/)
  );

  act(() => skip.focus());
  fireEvent.click(skip);
  expect(screen.queryByRole("button", { name: "Pular abertura" })).toBeNull();
  await waitFor(() =>
    expect(screen.getByRole("heading", { name: "Home" })).toHaveFocus()
  );
  expect(container.querySelector("[data-home-hero]")).toHaveAttribute(
    "data-opening-revealed"
  );
  expect(screen.queryByRole("button", { name: "Rever abertura" })).toBeNull();
});

it("does not open when the first-paint deadline is already over", () => {
  renderOpening(false);
  expect(screen.queryByRole("button", { name: "Pular abertura" })).toBeNull();
  expect(screen.getByRole("heading", { name: "Home" })).toBeVisible();
});

it("does not admit the panel if the boot marker expires before the queued admission", async () => {
  const { container } = renderOpening();
  container
    .querySelector("[data-home-hero]")
    ?.removeAttribute("data-opening-boot");

  await act(async () => {});
  expect(screen.getByRole("heading", { name: "Home" })).toBeVisible();
  expect(screen.queryByRole("button", { name: "Pular abertura" })).toBeNull();
  expect(container.querySelector("video")).toBeNull();
});

it("does not open at a deep link even if a marker is present", () => {
  history.replaceState(null, "", "/#experience");
  renderOpening();
  expect(screen.queryByRole("button", { name: "Pular abertura" })).toBeNull();
});

it("chooses a different quote on the next opening when storage keeps the previous one", async () => {
  localStorage.setItem(openingQuoteKey, "0");
  renderOpening();
  await screen.findByRole("button", { name: "Pular abertura" });
  expect(localStorage.getItem(openingQuoteKey)).not.toBe("0");
});

it("leaves the Home available when focus moves outside or media fails", async () => {
  const view = renderOpening();
  await screen.findByRole("button", { name: "Pular abertura" });
  const other = screen.getByRole("button", { name: "Outro controle" });
  act(() => other.focus());
  expect(other).toHaveFocus();
  expect(screen.queryByRole("button", { name: "Pular abertura" })).toBeNull();
  view.unmount();

  const { container } = renderOpening();
  await screen.findByRole("button", { name: "Pular abertura" });
  await waitFor(() =>
    expect(container.querySelector("[data-home-hero]")).not.toHaveAttribute(
      "data-opening-boot"
    )
  );
  fireEvent.error(container.querySelector("video")!);
  await waitFor(() =>
    expect(screen.queryByRole("button", { name: "Pular abertura" })).toBeNull()
  );
});

it("does not open with reduced motion, and closes on a mid-opening preference change", async () => {
  shouldReduce = true;
  const view = renderOpening();
  expect(screen.queryByRole("button", { name: "Pular abertura" })).toBeNull();
  view.unmount();

  shouldReduce = false;
  renderOpening();
  await screen.findByRole("button", { name: "Pular abertura" });
  shouldReduce = true;
  act(() =>
    preference.dispatchEvent(
      Object.assign(new Event("change"), { matches: true })
    )
  );
  expect(screen.queryByRole("button", { name: "Pular abertura" })).toBeNull();
});

it("opens when quote history storage is unavailable", async () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new Error("Storage disabled");
  });
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("Storage disabled");
  });
  renderOpening();
  await screen.findByRole("button", { name: "Pular abertura" });
});

it("waits 250 ms after the ribbon finishes, with a timeout if playback never ends", () => {
  vi.useFakeTimers();
  const dismiss = vi.fn();
  const view = render(
    <ThemeProvider initialTheme="light">
      <OpeningPanel lang="en" quoteIndex={1} onDismiss={dismiss} />
    </ThemeProvider>
  );
  const video = view.container.querySelector("video")!;
  expect(video).toHaveAttribute("src", "/opening/copper-light.mp4");
  fireEvent.ended(video);
  act(() => vi.advanceTimersByTime(249));
  expect(dismiss).not.toHaveBeenCalled();
  act(() => vi.advanceTimersByTime(1));
  expect(dismiss).toHaveBeenCalledWith(true);
  view.unmount();

  dismiss.mockClear();
  render(
    <ThemeProvider initialTheme="light">
      <OpeningPanel lang="en" quoteIndex={1} onDismiss={dismiss} />
    </ThemeProvider>
  );
  act(() => vi.advanceTimersByTime(4200));
  expect(dismiss).toHaveBeenCalledWith(true);
});

it("reveals the Home without waiting for the timeout when the ribbon stalls before its first frame", () => {
  vi.useFakeTimers();
  const dismiss = vi.fn();
  const { container } = render(
    <ThemeProvider initialTheme="light">
      <OpeningPanel lang="en" quoteIndex={1} onDismiss={dismiss} />
    </ThemeProvider>
  );

  const video = container.querySelector("video")!;
  fireEvent.stalled(video);
  expect(dismiss).toHaveBeenCalledExactlyOnceWith(true);

  fireEvent.error(video);
  act(() => vi.advanceTimersByTime(4200));
  expect(dismiss).toHaveBeenCalledTimes(1);
});

it("keeps the ribbon on screen if loading stalls after the first frame", () => {
  vi.useFakeTimers();
  const dismiss = vi.fn();
  const { container } = render(
    <ThemeProvider initialTheme="light">
      <OpeningPanel lang="en" quoteIndex={1} onDismiss={dismiss} />
    </ThemeProvider>
  );

  const video = container.querySelector("video")!;
  fireEvent.loadedData(video);
  fireEvent.stalled(video);
  expect(dismiss).not.toHaveBeenCalled();

  fireEvent.ended(video);
  act(() => vi.advanceTimersByTime(250));
  expect(dismiss).toHaveBeenCalledExactlyOnceWith(true);
});

it("keeps the same source focused through the deadline when the visitor is reading", () => {
  vi.useFakeTimers();
  const dismiss = vi.fn();
  const { container } = render(
    <ThemeProvider initialTheme="light">
      <OpeningPanel lang="en" quoteIndex={1} onDismiss={dismiss} />
    </ThemeProvider>
  );
  const source = screen.getByRole("link", { name: /Source/ });
  act(() => source.focus());
  const video = container.querySelector("video")!;
  fireEvent.stalled(video);
  fireEvent.error(video);
  fireEvent.ended(video);
  act(() => vi.advanceTimersByTime(5000));
  expect(source).toHaveFocus();
  expect(screen.getByText("Tim Berners-Lee")).toBeInTheDocument();
  expect(dismiss).not.toHaveBeenCalled();
  fireEvent.keyDown(document, { key: "Escape" });
  expect(dismiss).toHaveBeenCalledWith(true);
});

it("releases the opening on scroll without taking focus from the visitor", async () => {
  renderOpening();
  await screen.findByRole("button", { name: "Pular abertura" });
  vi.spyOn(window, "scrollY", "get").mockReturnValue(160);
  fireEvent.scroll(window);
  expect(screen.queryByRole("button", { name: "Pular abertura" })).toBeNull();
  expect(screen.getByRole("heading", { name: "Home" })).not.toHaveFocus();
});

it("does not mount the opening after the first-paint marker expires during loading", async () => {
  const { container } = renderOpening();
  container
    .querySelector("[data-home-hero]")
    ?.removeAttribute("data-opening-boot");
  await act(async () => {
    await vi.dynamicImportSettled();
  });
  expect(screen.queryByRole("button", { name: "Pular abertura" })).toBeNull();
  expect(screen.getByRole("heading", { name: "Home" })).toBeVisible();
});

it("keeps the opening available when the visitor touches the quote to read it", () => {
  vi.useFakeTimers();
  const dismiss = vi.fn();
  const { container } = render(
    <ThemeProvider initialTheme="light">
      <OpeningPanel lang="en" quoteIndex={0} onDismiss={dismiss} />
    </ThemeProvider>
  );
  fireEvent.pointerDown(container.querySelector("blockquote")!);
  fireEvent.ended(container.querySelector("video")!);
  act(() => vi.advanceTimersByTime(5000));
  expect(dismiss).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Skip opening" }));
  expect(dismiss).toHaveBeenCalledWith(true);
});
