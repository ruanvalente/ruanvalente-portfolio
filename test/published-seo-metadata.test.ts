import { expect, it, vi } from "vitest";
import { generateMetadata } from "@/app/layout";
import { generateMetadata as generateEnglishMetadata } from "@/app/page";
import { generateMetadata as generatePortugueseMetadata } from "@/app/pt-br/page";

vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-portfolio-language": "pt-BR" }),
}));

vi.mock("next/font/google", () => {
  const font = ({ variable }: { variable: string }) => ({ variable });
  return { Archivo: font, JetBrains_Mono: font, Playfair_Display: font };
});

vi.mock("@/content/seo.json", async (original) => {
  const { default: content } = await original<{
    default: typeof import("@/content/seo.json");
  }>();
  return {
    default: {
      ...content,
      "pt-BR": {
        ...content["pt-BR"],
        image: `/portfolio-og-${"a".repeat(32)}.webp`,
        alt: "Ilustração",
      },
    },
  };
});

it("serves a published OG image with dimensions and alt in both metadata outputs", async () => {
  const image = `/portfolio-og-${"a".repeat(32)}.webp`;
  const metadata = await generateMetadata();
  const images = [
    {
      url: image,
      alt: "Ilustração",
      type: "image/webp",
      width: 1200,
      height: 630,
    },
  ];
  expect(metadata).toMatchObject({
    openGraph: { images },
    twitter: { images },
  });
  expect(metadata.alternates?.canonical).toBe("/pt-br");
  expect(generatePortugueseMetadata()).toMatchObject({ openGraph: { images } });
  expect(generateEnglishMetadata()).toEqual({});
});
