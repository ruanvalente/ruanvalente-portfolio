import { expect, it } from "vitest";

import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { SITE_URL } from "@/lib/site";

it("lets crawlers find both self-canonical variants and reciprocal alternates", () => {
  expect(robots()).toEqual({
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  });
  const languages = {
    en: `${SITE_URL}/`,
    "pt-BR": `${SITE_URL}/pt-br`,
    "x-default": `${SITE_URL}/`,
  };

  expect(sitemap()).toEqual(
    [languages.en, languages["pt-BR"]].map((url) => ({
      url,
      alternates: { languages },
    }))
  );
});
