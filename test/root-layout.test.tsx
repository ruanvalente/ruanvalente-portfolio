import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";

import published from "@/content/seo.json";
import RootLayout, { generateMetadata, generateViewport } from "@/app/layout";
import { ADMIN_LAYOUT_HEADER } from "@/lib/admin/config";
import { SITE_AUTHOR, SITE_URL } from "@/lib/site";
import { THEME_COLORS } from "@/lib/theme";

const { cookieStore, requestHeaders } = vi.hoisted(() => ({
  cookieStore: new Map<string, { value: string }>(),
  requestHeaders: new Headers(),
}));

vi.mock("next/headers", () => ({
  cookies: async () => cookieStore,
  headers: async () => requestHeaders,
}));

vi.mock("next/font/google", () => {
  const font = ({ variable }: { variable: string }) => ({ variable });
  return { Archivo: font, JetBrains_Mono: font, Playfair_Display: font };
});

beforeEach(() => {
  cookieStore.clear();
  requestHeaders.delete("x-portfolio-language");
  requestHeaders.delete(ADMIN_LAYOUT_HEADER);
});

it.each([
  ["en", "en_US", "Software Engineer", "/", "/opengraph-image"],
  [
    "pt-BR",
    "pt_BR",
    "Engenheiro de Software",
    "/pt-br",
    "/pt-br/opengraph-image",
  ],
  ["unsupported", "en_US", "Software Engineer", "/", "/opengraph-image"],
])(
  "generates consistent search and social metadata for %s",
  async (value, locale, _role, path, imagePath) => {
    requestHeaders.set("x-portfolio-language", value);
    cookieStore.set("language", { value: locale === "pt_BR" ? "en" : "pt-BR" });
    const metadata = await generateMetadata();

    const copy = path === "/pt-br" ? published["pt-BR"] : published.en;
    expect(metadata).toMatchObject({
      title: copy.title,
      alternates: {
        canonical: path,
        languages: { en: "/", "pt-BR": "/pt-br", "x-default": "/" },
      },
      openGraph: {
        locale,
        title: metadata.title,
        description: metadata.description,
        url: path,
      },
      twitter: {
        title: metadata.title,
        description: metadata.description,
        images: [
          {
            url: copy.image ?? imagePath,
            alt: copy.image ? copy.alt : metadata.title,
          },
        ],
      },
      robots: { index: true, follow: true },
    });
    expect(metadata.metadataBase?.toString()).toBe(new URL(SITE_URL).href);
  }
);

it("emits language, theme and structured data in the server layout", async () => {
  requestHeaders.set("x-portfolio-language", "pt-BR");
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

it("does not render public section links or personal metadata in the admin view", async () => {
  requestHeaders.set(ADMIN_LAYOUT_HEADER, "1");
  const markup = renderToStaticMarkup(
    await RootLayout({ children: <main>Private area</main> })
  );
  const document = new DOMParser().parseFromString(markup, "text/html");
  expect(
    document.querySelector(
      "header, footer, nav, script[type='application/ld+json']"
    )
  ).toBeNull();
  expect(document.querySelector("main")?.textContent).toBe("Private area");
});
