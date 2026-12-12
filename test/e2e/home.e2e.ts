import { expect, test, type Page } from "@playwright/test";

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
      name: /^email contato\.ruanvalente@gmail\.com$/i,
    });

    await expect(emailLink).toBeVisible();
    await expect(emailLink).toHaveAttribute(
      "href",
      "mailto:contato.ruanvalente@gmail.com"
    );
    await expect(contact.getByRole("textbox")).toHaveCount(0);
    await expect(
      contact.getByRole("button", { name: "Open email app" })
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
    .getByRole("button", { name: "Copy email", exact: true })
    .click();

  await expect(contact.getByRole("status")).toHaveText(
    "Could not copy the email. Copy the address manually."
  );
  const address = contact.getByRole("textbox", {
    name: "Email address to copy manually",
  });

  await expect(address).toHaveValue("contato.ruanvalente@gmail.com");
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
    const openMenu = page.getByRole("button", { name: "Open menu" });
    const navigation = page.getByRole("navigation", {
      name: "Mobile navigation",
    });
    const contact = navigation.getByRole("link", { name: "Contact" });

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
  await expectResume(page, "Resume", "ruanvalente-resume-en.pdf");

  await page.getByRole("button", { name: "Choose theme" }).click();
  await page.getByRole("menuitemradio", { name: "Dark" }).click();
  await expect(root).toHaveAttribute("data-theme", "dark");

  await page.getByRole("link", { name: "Change language: Portuguese" }).click();
  await expect(page).toHaveURL("/pt-br");
  await expect(root).toHaveAttribute("lang", "pt-BR");
  await expect(root).toHaveAttribute("data-theme", "dark");

  await page.reload();
  await expect(page).toHaveURL("/pt-br");
  await expect(root).toHaveAttribute("lang", "pt-BR");
  await expect(root).toHaveAttribute("data-theme", "dark");
  await expectResume(page, "Currículo", "ruanvalente-resume.pdf");
});
