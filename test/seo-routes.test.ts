import { expect, it } from "vitest";

import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { SITE_URL } from "@/lib/site";

it("lets crawlers find the canonical home page through the sitemap", () => {
  expect(robots()).toEqual({
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  });
  expect(sitemap()).toMatchObject([
    { url: SITE_URL, lastModified: expect.any(Date) },
  ]);
});
