import copyData from "../../content/copy.json";
import { expect, test, type Page } from "@playwright/test";

const copyLabels = copyData.strings;

test.beforeEach(async ({ context, baseURL }) => {
  await context.route("**/*", async (route) => {
    if (new URL(route.request().url()).origin === baseURL) {
      await route.continue();
    } else {
      await route.abort();
    }
  });
});

test.describe("contact without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("leaves the email link usable without collecting form fields", async ({
    page,
  }) => {
    await page.goto("/#contact");

    const contact = page.locator("#contact");
    const emailLink = contact.getByRole("link", {
      name: `${copyLabels.en["contact.email"]} ${copyData.contact.email}`,
    });

    await expect(emailLink).toBeVisible();
    await expect(emailLink).toHaveAttribute(
      "href",
      `mailto:${copyData.contact.email}`
    );
    await expect(contact.getByRole("textbox")).toHaveCount(0);
    await expect(
      contact.getByRole("button", {
        name: copyLabels["en"]["contact.form.openMail"],
      })
    ).toHaveCount(0);
  });
});

test("announces a failed copy and makes the address selectable", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: () => Promise.reject(new Error("Clipboard denied")),
      },
    });
    document.execCommand = () => false;
  });

  await page.goto("/#contact");
  const contact = page.locator("#contact");
  await contact
    .getByRole("button", {
      name: copyLabels["en"]["contact.copy"],
      exact: true,
    })
    .click();

  await expect(contact.getByRole("status")).toHaveText(
    copyLabels["en"]["contact.copyError"]
  );
  const address = contact.getByRole("textbox", {
    name: copyLabels["en"]["contact.copyAddress"],
  });

  await expect(address).toHaveValue(copyData.contact.email);
  await address.focus();
  expect(
    await address.evaluate(
      (element) =>
        element instanceof HTMLInputElement &&
        element.selectionStart === 0 &&
        element.selectionEnd === element.value.length
    )
  ).toBe(true);
});

test.describe("navigation in a short window", () => {
  test.use({ viewport: { width: 667, height: 375 }, hasTouch: true });

  test("scrolls the menu independently and exposes its final link to the keyboard", async ({
    page,
  }) => {
    await page.goto("/");
    const openMenu = page.getByRole("button", {
      name: copyLabels["en"]["nav.menu"],
    });
    const navigation = page.getByRole("navigation", {
      name: copyLabels["en"]["nav.mobile"],
    });
    const contact = navigation.locator('a[href="#contact"]');

    await openMenu.press("Enter");
    await expect(navigation).toBeVisible();
    await expect(contact).not.toBeInViewport({ ratio: 0.9 });

    await page.mouse.move(250, 250);
    await page.mouse.wheel(0, 500);
    await expect(contact).toBeInViewport({ ratio: 0.9 });
    expect(await page.evaluate(() => window.scrollY)).toBe(0);

    await page.keyboard.press("Escape");
    await expect(navigation).not.toBeVisible();
    await expect(openMenu).toBeFocused();

    await openMenu.press("Enter");
    for (let step = 0; step < 10; step++) {
      await page.keyboard.press("Tab");
      if (
        await contact.evaluate((element) => document.activeElement === element)
      )
        break;
    }
    await expect(contact).toBeFocused();
    await expect(contact).toBeInViewport({ ratio: 0.9 });
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#contact$/);
    await expect(navigation).not.toBeVisible();
  });
});

async function expectResume(page: Page, name: string, file: string) {
  const resume = page.getByRole("link", { name, exact: true });
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    resume.click(),
  ]);

  expect(download.suggestedFilename()).toBe(file);
  expect(new URL(download.url()).pathname).toBe(`/${file}`);
  expect(await download.failure()).toBeNull();
}

test("keeps the theme and uses the correct resume after switching languages", async ({
  page,
}) => {
  await page.goto("/");
  const root = page.locator("html");
  await expect(root).toHaveAttribute("lang", "en");
  await expectResume(
    page,
    copyLabels.en["nav.resume"],
    "ruanvalente-resume-en.pdf"
  );

  await page.getByRole("button", { name: "Choose theme" }).click();
  await page.getByRole("menuitemradio", { name: "Dark" }).click();
  await expect(root).toHaveAttribute("data-theme", "dark");

  await page
    .getByRole("link", { name: "PT — Change language: Portuguese" })
    .click();
  await expect(page).toHaveURL("/pt-br");
  await expect(root).toHaveAttribute("lang", "pt-BR");
  await expect(root).toHaveAttribute("data-theme", "dark");

  await page.reload();
  await expect(page).toHaveURL("/pt-br");
  await expect(root).toHaveAttribute("lang", "pt-BR");
  await expect(root).toHaveAttribute("data-theme", "dark");
  await expectResume(
    page,
    copyLabels["pt-BR"]["nav.resume"],
    "ruanvalente-resume.pdf"
  );
});

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]) {
  test(`keeps visible link labels and anchor navigation at ${viewport.width}px`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/#contact");

    const instagramUrl = copyData.contact.instagram;
    const instagramAddress = instagramUrl
      .replace(/^https:\/\/(?:www\.)?/i, "")
      .replace(/\/$/, "");

    for (const locale of ["en", "pt-BR"] as const) {
      const link = page.locator("#contact").getByRole("link", {
        name: `${copyLabels[locale]["contact.instagram"]} ${instagramAddress}`,
        exact: true,
      });
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute("href", instagramUrl);
      await link.focus();
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Tab");
      await expect(link).toBeFocused();

      const menu = page.getByRole("button", {
        name: copyLabels[locale]["nav.menu"],
      });
      if (await menu.isVisible()) {
        await menu.focus();
        await page.keyboard.press("Enter");
        await expect(
          page.getByRole("button", { name: copyLabels[locale]["nav.close"] })
        ).toHaveAttribute("aria-expanded", "true");
      }

      const toPortuguese = locale === "en";
      const shortLabel = toPortuguese ? "PT" : "EN";
      const name = toPortuguese ? /^PT .*Portuguese$/ : /^EN .*Inglês$/;
      const languageLink = page.getByRole("link", { name });
      await expect(languageLink).toHaveText(shortLabel);
      await expect(languageLink).toHaveAttribute(
        "hreflang",
        toPortuguese ? "pt-BR" : "en"
      );
      await languageLink.focus();
      await expect(languageLink).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(
        toPortuguese ? "/pt-br#contact" : "/#contact"
      );
      await expect(page.locator("html")).toHaveAttribute(
        "lang",
        toPortuguese ? "pt-BR" : "en"
      );
    }
  });
}
