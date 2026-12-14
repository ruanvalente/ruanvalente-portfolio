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
import { openingQuoteKey, openingSeenKey } from "@/lib/portfolio-opening";

import { OpeningPanel } from "./opening-panel";
import { PortfolioOpening } from "./portfolio-opening";

const reduced = "(prefers-reduced-motion: reduce)";
const preference = new EventTarget();
let shouldReduce: boolean;

beforeEach(() => {
  sessionStorage.clear();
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
  vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
  vi.spyOn(window, "scrollY", "get").mockReturnValue(0);
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
  vi.stubGlobal("requestIdleCallback", (callback: () => void) =>
    setTimeout(callback, 0)
  );
  vi.stubGlobal("cancelIdleCallback", clearTimeout);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function renderOpening() {
  return render(
    <ThemeProvider initialTheme="dark">
      <div data-home-hero>
        <h1 tabIndex={-1}>Home</h1>
        <PortfolioOpening lang="pt-BR" />
        <button type="button">Outro controle</button>
      </div>
    </ThemeProvider>
  );
}

it("shows the dark ribbon, remembers the visit and closes on Escape", async () => {
  const { container } = renderOpening();
  const skip = await screen.findByRole("button", { name: "Pular abertura" });
  expect(skip).not.toHaveFocus();
  expect(screen.getByRole("link", { name: /Fonte/ })).toHaveAttribute(
    "href",
    expect.stringMatching(/^https:/)
  );
  expect(container.querySelector("video")).toHaveAttribute(
    "src",
    "/opening/copper-dark.mp4"
  );
  expect(sessionStorage.getItem(openingSeenKey)).toBe("1");
  expect(localStorage.getItem(openingQuoteKey)).not.toBeNull();

  fireEvent.keyDown(document, { key: "Escape" });
  expect(screen.queryByRole("button", { name: "Pular abertura" })).toBeNull();
});

it("replays explicitly, moves focus to Skip and restores focus without repeating the quote", async () => {
  sessionStorage.setItem(openingSeenKey, "1");
  localStorage.setItem(openingQuoteKey, "0");
  const { container } = renderOpening();
  expect(screen.queryByRole("button", { name: "Pular abertura" })).toBeNull();
  const replay = screen.getByRole("button", { name: "Rever abertura" });
  fireEvent.click(replay);

  const skip = await screen.findByRole("button", { name: "Pular abertura" });
  expect(skip).toHaveFocus();
  const first = container.querySelector("blockquote")?.textContent;
  expect(localStorage.getItem(openingQuoteKey)).not.toBe("0");
  fireEvent.click(skip);
  expect(screen.queryByRole("button", { name: "Pular abertura" })).toBeNull();
  await waitFor(() => expect(replay).toHaveFocus());

  fireEvent.click(replay);
  await screen.findByRole("button", { name: "Pular abertura" });
  expect(container.querySelector("blockquote")?.textContent).not.toBe(first);
});

it("skips autoplay on anchor navigation and does not block scroll during replay", async () => {
  history.replaceState(null, "", "/#experience");
  renderOpening();
  expect(screen.queryByRole("button", { name: "Pular abertura" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Rever abertura" }));
  await screen.findByRole("button", { name: "Pular abertura" });
  vi.mocked(
    Object.getOwnPropertyDescriptor(window, "scrollY")!.get!
  ).mockReturnValue(300);
  fireEvent.scroll(window);
  expect(screen.queryByRole("button", { name: "Pular abertura" })).toBeNull();
});

it("leaves the Home available when focus moves outside or media fails", async () => {
  const { container } = renderOpening();
  await screen.findByRole("button", { name: "Pular abertura" });
  const other = screen.getByRole("button", { name: "Outro controle" });
  act(() => other.focus());
  expect(other).toHaveFocus();
  expect(screen.queryByRole("button", { name: "Pular abertura" })).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "Rever abertura" }));
  await screen.findByRole("button", { name: "Pular abertura" });
  fireEvent.error(container.querySelector("video")!);
  expect(screen.queryByRole("button", { name: "Pular abertura" })).toBeNull();
});

it("does not start with reduced motion and closes if the preference changes", async () => {
  shouldReduce = true;
  renderOpening();
  const replay = screen.getByRole("button", { name: "Rever abertura" });
  fireEvent.click(replay);
  expect(screen.queryByRole("button", { name: "Pular abertura" })).toBeNull();
  expect(sessionStorage.getItem(openingSeenKey)).toBeNull();

  shouldReduce = false;
  fireEvent.click(replay);
  await screen.findByRole("button", { name: "Pular abertura" });

  shouldReduce = true;
  act(() =>
    preference.dispatchEvent(
      Object.assign(new Event("change"), { matches: true })
    )
  );
  expect(screen.queryByRole("button", { name: "Pular abertura" })).toBeNull();
});

it("still allows explicit replay when browser storage is disabled", async () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new Error("Storage disabled");
  });
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("Storage disabled");
  });
  renderOpening();
  fireEvent.click(screen.getByRole("button", { name: "Rever abertura" }));
  await screen.findByRole("button", { name: "Pular abertura" });
});

it("automatically dismisses after the short playback window", () => {
  vi.useFakeTimers();
  const dismiss = vi.fn();
  const { unmount, container } = render(
    <ThemeProvider initialTheme="light">
      <OpeningPanel
        lang="en"
        quoteIndex={1}
        manual={false}
        onDismiss={dismiss}
      />
    </ThemeProvider>
  );
  expect(container.querySelector("video")).toHaveAttribute(
    "src",
    "/opening/copper-light.mp4"
  );
  act(() => vi.advanceTimersByTime(3400));
  expect(dismiss).toHaveBeenCalledWith(true);
  unmount();
});

it("keeps the same quote and its source available while reading or replaying", () => {
  vi.useFakeTimers();
  const dismiss = vi.fn();
  const view = render(
    <ThemeProvider initialTheme="light">
      <OpeningPanel
        lang="en"
        quoteIndex={1}
        manual={false}
        onDismiss={dismiss}
      />
    </ThemeProvider>
  );

  const source = screen.getByRole("link", { name: /Source/ });
  act(() => source.focus());
  act(() => vi.advanceTimersByTime(5000));
  expect(source).toHaveFocus();
  expect(screen.getByText("Tim Berners-Lee")).toBeInTheDocument();
  expect(dismiss).not.toHaveBeenCalled();

  view.rerender(
    <ThemeProvider initialTheme="light">
      <OpeningPanel lang="en" quoteIndex={1} manual onDismiss={dismiss} />
    </ThemeProvider>
  );
  act(() => vi.advanceTimersByTime(10000));
  expect(screen.getByRole("button", { name: "Skip opening" })).toHaveFocus();
  expect(dismiss).not.toHaveBeenCalled();

  fireEvent.keyDown(document, { key: "Escape" });
  expect(dismiss).toHaveBeenCalledWith(true);
});
