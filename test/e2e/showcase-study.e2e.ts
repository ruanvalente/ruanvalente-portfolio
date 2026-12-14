import { expect, test, type Page } from "@playwright/test";

const study = "[data-showcase-study]";
const threeSignature = /THREE\.WebGLRenderer|WebGLRenderer: Context Lost/;

test.use({
  launchOptions: {
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  },
});

function trackScripts(page: Page) {
  const scripts = new Map<string, Promise<string>>();
  page.on("response", (response) => {
    if (
      response.request().resourceType() === "script" &&
      new URL(response.url()).pathname.startsWith("/_next/")
    ) {
      scripts.set(
        response.url(),
        response.text().catch(() => "")
      );
    }
  });
  return scripts;
}

for (const { route, language, viewport, explore, rotate, back } of [
  {
    route: "/",
    language: "EN",
    viewport: { width: 1440, height: 900 },
    explore: "Explore in 3D",
    rotate: "Rotate piece",
    back: "Back to 2D",
  },
  {
    route: "/pt-br",
    language: "PT-BR",
    viewport: { width: 390, height: 844 },
    explore: "Explorar em 3D",
    rotate: "Girar peça",
    back: "Voltar ao 2D",
  },
]) {
  test(`loads Three.js only after the opt-in on ${language}`, async ({
    page,
  }, info) => {
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const scripts = trackScripts(page);
    await page.goto(route);
    const card = page.locator("#showcase-vero-preco");
    const figure = card.locator(study);
    const start = figure.getByRole("button", { name: explore });
    await expect(page.locator(study)).toHaveCount(1);
    await start.focus();
    await expect(start).toBeFocused();

    // Observe the first two seconds after hydration and before user opt-in.
    await page.waitForTimeout(2_000);
    const before = [...scripts.keys()];
    expect(before.length).toBeGreaterThan(0);
    expect((await Promise.all(scripts.values())).join(" ")).not.toMatch(
      threeSignature
    );
    const bounds = await figure.boundingBox();
    await figure.screenshot({
      path: info.outputPath(`copper-static-${language}.png`),
    });

    await page.keyboard.press("Enter");
    const canvas = figure.locator("canvas");
    await expect(canvas).toBeVisible();
    await expect(figure.locator('[data-study-state="ready"]')).toBeVisible();
    await expect(figure.getByRole("button", { name: back })).toBeFocused();
    const dynamic = [...scripts.entries()].filter(
      ([url]) => !before.includes(url)
    );
    expect(dynamic.length).toBeGreaterThan(0);
    expect(
      (await Promise.all(dynamic.map(([, script]) => script))).join(" ")
    ).toMatch(threeSignature);

    const dimensions = await figure.boundingBox();
    expect(dimensions?.width).toBe(bounds?.width);
    expect(dimensions?.height).toBe(bounds?.height);
    await figure.screenshot({
      path: info.outputPath(`copper-three-${language}.png`),
    });

    await page.keyboard.press("Tab");
    await expect(figure.getByRole("button", { name: rotate })).toBeFocused();
    const firstView = await canvas.screenshot();
    await page.keyboard.press("Space");
    const secondView = await canvas.screenshot();
    expect(secondView.equals(firstView)).toBe(false);

    await figure.getByRole("button", { name: back }).click();
    await expect(canvas).toHaveCount(0);
    await expect(start).toBeFocused();
    await expect(card.getByRole("heading", { level: 3 })).toBeVisible();
    await expect(card.getByRole("link").first()).toBeVisible();
  });
}

test("keeps the static view if WebGL is unavailable", async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      configurable: true,
      value(this: HTMLCanvasElement, type: string, ...options: unknown[]) {
        if (type === "webgl2") return null;
        return Reflect.apply(getContext, this, [type, ...options]);
      },
    });
  });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const scripts = trackScripts(page);
  await page.goto("/pt-br#showcase-vero-preco");
  const figure = page.locator(study);
  await figure.getByRole("button", { name: "Explorar em 3D" }).click();
  await expect(figure.getByRole("status")).toHaveText(/3D indisponível/);
  await expect(figure.locator("[data-study-poster]")).toBeVisible();
  await expect(figure.locator("canvas")).toHaveCount(0);
  expect((await Promise.all(scripts.values())).join(" ")).not.toMatch(
    threeSignature
  );
});

test("returns to the illustration after WebGL context loss", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/#showcase-vero-preco");
  const figure = page.locator(study);
  await figure.getByRole("button", { name: "Explore in 3D" }).click();
  const canvas = figure.locator("canvas");
  await expect(canvas).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(
    figure.getByRole("button", { name: "Rotate piece" })
  ).toBeFocused();
  await canvas.evaluate((element: HTMLCanvasElement) => {
    const extension = element
      .getContext("webgl2")
      ?.getExtension("WEBGL_lose_context");
    if (!extension)
      throw new Error("WebGL context-loss test requires the extension");
    extension.loseContext();
  });
  await expect(figure.getByRole("status")).toHaveText(/3D unavailable/);
  await expect(canvas).toHaveCount(0);
  await expect(figure.locator("[data-study-poster]")).toBeVisible();
  await expect(
    figure.getByRole("button", { name: "Explore in 3D" })
  ).toBeFocused();
});

test("does not offer 3D when the visitor requests reduced motion", async ({
  page,
}) => {
  const scripts = trackScripts(page);
  await page.goto("/pt-br#showcase-vero-preco");
  const figure = page.locator(study);
  await expect(figure.locator("[data-study-poster]")).toBeVisible();
  await expect(figure.getByRole("button")).toHaveCount(0);
  expect((await Promise.all(scripts.values())).join(" ")).not.toMatch(
    threeSignature
  );
});

test.describe("the static poster without JavaScript", () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 640 } });

  test("preserves the poster, project text and links at 200% text", async ({
    page,
  }) => {
    await page.route("**/pt-br", async (route) => {
      const response = await route.fetch();
      const body = (await response.text()).replace(
        "</head>",
        "<style>html { font-size: 200% !important; }</style></head>"
      );
      await route.fulfill({ response, body });
    });
    await page.goto("/pt-br#showcase-vero-preco");
    const card = page.locator("#showcase-vero-preco");
    const figure = card.locator(study);
    await expect(figure.locator("[data-study-poster]")).toBeVisible();
    await expect(figure.getByRole("button")).toHaveCount(0);
    await expect(card.getByRole("heading")).toBeVisible();
    await expect(card.getByRole("link").first()).toBeVisible();
    expect(await figure.evaluate((element) => element.scrollWidth)).toBe(
      await figure.evaluate((element) => element.clientWidth)
    );
  });
});
