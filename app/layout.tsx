import type React from "react";
import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";

import { Archivo, Playfair_Display } from "next/font/google";

import { Header } from "@/components/shared/header";
import { Footer } from "@/components/shared/footer";
import { MotionProvider } from "@/components/shared/motion-provider";

import "./globals.css";
import { LanguageProvider } from "@/context/language-context";
import {
  getSocialImagePath,
  LANGUAGE_ALTERNATES,
  LANGUAGE_HEADER,
  LANGUAGE_PATHS,
} from "@/lib/locale";
import { ADMIN_LAYOUT_HEADER } from "@/lib/admin/config";
import { ThemeProvider } from "@/context/theme-context";
import { getTheme, getThemeColorMetas, THEME_COOKIE } from "@/lib/theme";
import { INSTAGRAM_URL, SITE_AUTHOR, SITE_NAME, SITE_URL } from "@/lib/site";

const fontSans = Archivo({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: "variable",
  display: "swap",
});

const fontSerif = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-serif",
  style: ["italic"],
  weight: ["400", "500"],
  display: "swap",
});

export async function generateViewport(): Promise<Viewport> {
  const cookieStore = await cookies();
  const theme = getTheme(cookieStore.get(THEME_COOKIE)?.value);

  return {
    width: "device-width",
    initialScale: 1,
    themeColor: getThemeColorMetas(theme),
  };
}

const JSON_LD_PERSON = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: SITE_AUTHOR,
  url: SITE_URL,
  worksFor: {
    "@type": "Organization",
    name: "Compass UOL",
  },
  sameAs: [
    "https://github.com/ruanvalente",
    "https://www.linkedin.com/in/ruan-valente",
    INSTAGRAM_URL,
  ],
};

const COPY = {
  en: {
    role: "Software Engineer",
    keywords: [
      "Software Engineering",
      "Frontend Engineering",
      "Accessibility",
      "Web Performance",
    ],
    title: "Ruan Valente | Software Engineer",
    description:
      "Software Engineer with 5+ years of experience, specializing in Frontend Engineering and software architecture. Explore web, mobile, cloud, and AI projects.",
  },
  "pt-BR": {
    role: "Engenheiro de Software",
    keywords: [
      "Engenharia de Software",
      "Engenharia Frontend",
      "Acessibilidade",
      "Performance Web",
    ],
    title: "Ruan Valente | Engenheiro de Software",
    description:
      "Engenheiro de Software com 5+ anos de experiência, com foco em Frontend e arquitetura. Conheça projetos web, mobile, cloud e IA.",
  },
} as const;

async function getRequestLanguage() {
  const requestHeaders = await headers();
  return requestHeaders.get(LANGUAGE_HEADER) === "pt-BR" ? "pt-BR" : "en";
}

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getRequestLanguage();
  const copy = COPY[lang];

  return {
    metadataBase: new URL(SITE_URL),
    title: copy.title,
    description: copy.description,
    applicationName: SITE_NAME,
    keywords: [
      ...copy.keywords,
      "React",
      "Next.js",
      "TypeScript",
      "Design Systems",
    ],
    authors: [{ name: SITE_AUTHOR }],
    creator: SITE_AUTHOR,
    publisher: SITE_AUTHOR,
    alternates: {
      canonical: LANGUAGE_PATHS[lang],
      languages: LANGUAGE_ALTERNATES,
    },
    robots: {
      index: true,
      follow: true,
    },
    other: {
      "page-type": "service",
      "site-kind": "other",
      kind: "service",
    },
    openGraph: {
      type: "website",
      locale: lang === "pt-BR" ? "pt_BR" : "en_US",
      url: LANGUAGE_PATHS[lang],
      title: copy.title,
      description: copy.description,
      siteName: SITE_NAME,
    },
    twitter: {
      card: "summary_large_image",
      images: [{ url: getSocialImagePath(lang), alt: copy.title }],
      title: copy.title,
      description: copy.description,
      creator: "@ruantux",
    },
    manifest: "/manifest.json",
    icons: {
      icon: [
        {
          url: "/favicon.ico",
          sizes: "any",
        },
        {
          url: "/icon1.png",
          type: "image/png",
          sizes: "96x96",
        },
      ],
      apple: [
        {
          url: "/apple-icon.png",
          sizes: "180x180",
        },
      ],
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const lang = await getRequestLanguage();
  const theme = getTheme(cookieStore.get(THEME_COOKIE)?.value);
  const isAdmin = (await headers()).get(ADMIN_LAYOUT_HEADER) === "1";

  return (
    <html
      lang={lang}
      data-theme={theme}
      data-type="service"
      data-site-kind="other"
      data-kind="service"
    >
      <body
        id="top"
        className={`${fontSans.variable} ${fontSerif.variable} font-sans antialiased`}
      >
        {!isAdmin && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                ...JSON_LD_PERSON,
                jobTitle: COPY[lang].role,
              }),
            }}
          />
        )}
        <ThemeProvider initialTheme={theme}>
          <LanguageProvider initialLanguage={lang}>
            <MotionProvider>
              {!isAdmin && <Header />}
              {children}
            </MotionProvider>
            {!isAdmin && <Footer />}
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
