import { afterEach, describe, expect, it, vi } from "vitest";

import { copyText } from "@/lib/clipboard";

const originalExecCommand = document.execCommand;

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  if (originalExecCommand === undefined) {
    delete (document as unknown as Record<string, unknown>).execCommand;
  } else {
    document.execCommand = originalExecCommand;
  }
  const clipboard = (window.navigator as unknown as Record<string, unknown>)
    .clipboard;
  if (clipboard !== undefined) {
    delete (window.navigator as unknown as Record<string, unknown>).clipboard;
  }
});

describe("copyText", () => {
  it("falls back to execCommand without navigator.clipboard", async () => {
    delete (window.navigator as unknown as Record<string, unknown>).clipboard;
    const execCommand = vi.fn(() => true);
    document.execCommand = execCommand as typeof document.execCommand;

    await copyText("hello@example.com");

    expect(execCommand).toHaveBeenCalledWith("copy");
  });

  it("falls back to execCommand when writeText rejects", async () => {
    const writeText = vi.fn().mockRejectedValue(new Error("denied"));
    Object.defineProperty(window.navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    const execCommand = vi.fn(() => true);
    document.execCommand = execCommand as typeof document.execCommand;

    await copyText("hello@example.com");

    expect(writeText).toHaveBeenCalledWith("hello@example.com");
    expect(execCommand).toHaveBeenCalledWith("copy");
  });

  it("does not call execCommand when writeText resolves", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(window.navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    const execCommand = vi.fn(() => true);
    document.execCommand = execCommand as typeof document.execCommand;

    await copyText("hello@example.com");

    expect(writeText).toHaveBeenCalledWith("hello@example.com");
    expect(execCommand).not.toHaveBeenCalled();
  });
});
