// @vitest-environment node
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";

import { SectionReveal } from "@/components/shared/section-reveal";

it("renders section content without hiding it before hydration", () => {
  const markup = renderToStaticMarkup(
    <SectionReveal>
      <h2>Featured builds</h2>
    </SectionReveal>
  );

  expect(markup).toContain("<h2>Featured builds</h2>");
  expect(markup).not.toContain("opacity:0");
});
