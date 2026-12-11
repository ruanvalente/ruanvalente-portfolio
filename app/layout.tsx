import type React from "react";
import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";

import { Archivo, Playfair_Display, JetBrains_Mono } from "next/font/google";

import { Header } from "@/components/shared/header";
import { Footer } from "@/components/shared/footer";
import { MotionProvider } from "@/components/shared/motion-provider";

import "./globals.css";
import { LanguageProvider } from "@/context/language-context";
import { getLanguage, LANGUAGE_COOKIE } from "@/lib/i18n";
import { ThemeProvider } from "@/context/theme-context";
import { getTheme, getThemeColorMetas, THEME_COOKIE } from "@/lib/theme";
import { INSTAGRAM_URL, SITE_AUTHOR, SITE_NAME, SITE_URL } from "@/lib/site";

const fontSans = Archivo({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: "variable",
  display: "swap",
});

const fontMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500"],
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

export async function generateMetadata(): Promise<Metadata> {
  const cookieStore = await cookies();
  const lang = getLanguage(cookieStore.get(LANGUAGE_COOKIE)?.value);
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
      canonical: "/",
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
      url: SITE_URL,
      title: copy.title,
      description: copy.description,
      siteName: SITE_NAME,
    },
    twitter: {
      card: "summary_large_image",
      images: [{ url: "/opengraph-image", alt: SITE_AUTHOR }],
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
  const lang = getLanguage(cookieStore.get(LANGUAGE_COOKIE)?.value);
  const theme = getTheme(cookieStore.get(THEME_COOKIE)?.value);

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
        className={`${fontSans.variable} ${fontMono.variable} ${fontSerif.variable} font-sans antialiased`}
      >
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var l=localStorage.getItem("language");if(l!=="pt-BR"&&l!=="en")return;document.cookie="language="+l+"; path=/; max-age=31536000; samesite=lax";if(l===document.documentElement.lang)return;if(sessionStorage.getItem("language-migrating"))return;sessionStorage.setItem("language-migrating","1");window.location.reload();}catch(e){}})();`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              ...JSON_LD_PERSON,
              jobTitle: COPY[lang].role,
            }),
          }}
        />
        <ThemeProvider initialTheme={theme}>
          <LanguageProvider initialLanguage={lang}>
            <MotionProvider>
              <Header />
              {children}
            </MotionProvider>
            <Footer />
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
