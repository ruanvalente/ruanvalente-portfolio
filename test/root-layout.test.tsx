import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";

import RootLayout, { generateMetadata, generateViewport } from "@/app/layout";
import { SITE_AUTHOR, SITE_URL } from "@/lib/site";
import { THEME_COLORS } from "@/lib/theme";

const cookieStore = vi.hoisted(() => new Map<string, { value: string }>());

vi.mock("next/headers", () => ({ cookies: async () => cookieStore }));

vi.mock("next/font/google", () => {
  const font = ({ variable }: { variable: string }) => ({ variable });
  return { Archivo: font, JetBrains_Mono: font, Playfair_Display: font };
});

beforeEach(() => cookieStore.clear());

it.each([
  ["en", "en_US", "Software Engineer"],
  ["pt-BR", "pt_BR", "Engenheiro de Software"],
  ["unsupported", "en_US", "Software Engineer"],
])(
  "generates consistent search and social metadata for %s",
  async (value, locale, role) => {
    cookieStore.set("language", { value });
    const metadata = await generateMetadata();

    expect(metadata).toMatchObject({
      title: expect.stringContaining(role),
      alternates: { canonical: "/" },
      openGraph: {
        locale,
        title: metadata.title,
        description: metadata.description,
        url: SITE_URL,
      },
      twitter: { title: metadata.title, description: metadata.description },
      robots: { index: true, follow: true },
    });
    expect(metadata.metadataBase?.toString()).toBe(new URL(SITE_URL).href);
  }
);

it("emits language, theme and structured data in the server layout", async () => {
  cookieStore.set("language", { value: "pt-BR" });
  cookieStore.set("theme", { value: "dark" });
  const markup = renderToStaticMarkup(
    await RootLayout({ children: <main>Portfolio content</main> })
  );
  const document = new DOMParser().parseFromString(markup, "text/html");
  const person = document.querySelector('script[type="application/ld+json"]');

  expect(document.documentElement.lang).toBe("pt-BR");
  expect(document.documentElement.dataset.theme).toBe("dark");
  expect(document.querySelector("main")?.textContent).toBe("Portfolio content");
  expect(JSON.parse(person?.textContent ?? "{}")).toMatchObject({
    "@context": "https://schema.org",
    "@type": "Person",
    name: SITE_AUTHOR,
    url: SITE_URL,
    sameAs: expect.arrayContaining(["https://github.com/ruanvalente"]),
  });
  await expect(generateViewport()).resolves.toMatchObject({
    width: "device-width",
    themeColor: THEME_COLORS.dark,
  });
});

it("uses system theme colors when the cookie is absent", async () => {
  await expect(generateViewport()).resolves.toMatchObject({
    themeColor: [
      { media: "(prefers-color-scheme: light)", color: THEME_COLORS.light },
      { media: "(prefers-color-scheme: dark)", color: THEME_COLORS.dark },
    ],
  });
});
