import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LanguageProvider } from "@/context/language-context";
import { ShowcaseStudy } from "./showcase-study";
import { mountCopperStudy } from "./showcase-study-scene";

vi.mock("./showcase-study-scene", () => ({
  mountCopperStudy: vi.fn(),
}));

const dispose = vi.fn();
const rotate = vi.fn();
const loseContext = vi.fn();
const context = { getExtension: () => ({ loseContext }) };
let motion: MediaQueryList;

beforeEach(() => {
  motion = Object.assign(new EventTarget(), {
    matches: true,
  }) as MediaQueryList;
  vi.spyOn(window, "matchMedia").mockReturnValue(motion);
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    context as unknown as WebGL2RenderingContext
  );
  vi.mocked(mountCopperStudy).mockReturnValue({ dispose, rotate });
});

afterEach(() => {
  vi.restoreAllMocks();
});

function renderStudy() {
  return render(
    <LanguageProvider initialLanguage="pt-BR">
      <ShowcaseStudy />
    </LanguageProvider>
  );
}

const explore = () => screen.getByRole("button", { name: "Explorar em 3D" });

async function openScene() {
  fireEvent.click(explore());
  return screen.findByRole("button", { name: "Voltar ao 2D" });
}

describe("the Showcase opt-in", () => {
  it("loads the scene only after opt-in, rotates on request and cleans up on return", async () => {
    renderStudy();
    expect(mountCopperStudy).not.toHaveBeenCalled();
    const goBack = await openScene();
    expect(mountCopperStudy).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "Girar peça" }));
    expect(rotate).toHaveBeenCalledOnce();
    fireEvent.click(goBack);
    expect(explore()).toBeVisible();
    expect(dispose).toHaveBeenCalledOnce();
  });

  it("keeps the illustration without WebGL", async () => {
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(null);
    renderStudy();
    fireEvent.click(explore());
    expect(await screen.findByText(/3D indisponível/)).toBeVisible();
    expect(mountCopperStudy).not.toHaveBeenCalled();
  });

  it("keeps the fallback and releases the context after a failed initialization", async () => {
    vi.mocked(mountCopperStudy).mockImplementationOnce(() => {
      throw new Error("Synthetic render failure");
    });
    renderStudy();
    fireEvent.click(explore());
    expect(await screen.findByText(/3D indisponível/)).toBeVisible();
    expect(loseContext).toHaveBeenCalledOnce();
  });

  it("disposes on context loss and allows a new attempt", async () => {
    renderStudy();
    await openScene();
    screen.getByRole("button", { name: "Girar peça" }).focus();
    const onContextLost = vi.mocked(mountCopperStudy).mock.calls[0][3];
    act(onContextLost);
    expect(await screen.findByText(/3D indisponível/)).toBeVisible();
    expect(explore()).toHaveFocus();
    expect(dispose).toHaveBeenCalledOnce();
    await openScene();
    expect(mountCopperStudy).toHaveBeenCalledTimes(2);
  });

  it("does not move focus back into the study if the visitor left it", async () => {
    renderStudy();
    await openScene();
    const outside = document.createElement("button");
    document.body.append(outside);
    try {
      outside.focus();
      act(vi.mocked(mountCopperStudy).mock.calls[0][3]);
      expect(outside).toHaveFocus();
    } finally {
      outside.remove();
    }
  });

  it("returns to a static illustration and disposes when motion preference changes", async () => {
    renderStudy();
    await openScene();
    act(() => {
      Object.assign(motion, { matches: false });
      motion.dispatchEvent(new Event("change"));
    });
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByText("Ilustração estática.")).toBeVisible();
    expect(dispose).toHaveBeenCalledOnce();
  });
});
