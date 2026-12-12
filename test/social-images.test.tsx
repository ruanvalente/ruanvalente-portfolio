import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

const createImage = vi.hoisted(() => vi.fn());
vi.mock("next/og", () => ({
  ImageResponse: class {
    constructor(element: ReactNode, size: object) {
      createImage(renderToStaticMarkup(element), size);
    }
  },
}));

import englishImage from "@/app/opengraph-image";
import portugueseImage from "@/app/pt-br/opengraph-image";

it("keeps social card role text consistent with each localized route", () => {
  englishImage();
  portugueseImage();
  const size = { width: 1200, height: 630 };
  expect(createImage).toHaveBeenNthCalledWith(
    1,
    expect.stringContaining("Software Engineer"),
    size
  );
  expect(createImage).toHaveBeenNthCalledWith(
    2,
    expect.stringContaining("Engenheiro de Software"),
    size
  );
});
