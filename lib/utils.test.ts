import { expect, it } from "vitest";

import { cn } from "@/lib/utils";

it("merges conflicting Tailwind classes while preserving independent variants", () => {
  expect(
    cn("px-2 py-1", [false, "hover:px-3"], { "px-4": true, hidden: false })
  ).toBe("py-1 hover:px-3 px-4");
});

it("merges the current Tailwind outline and shadow utilities", () => {
  expect(
    cn(
      "shadow-xs focus-visible:outline-solid",
      "shadow-md focus-visible:outline-hidden"
    )
  ).toBe("shadow-md focus-visible:outline-hidden");
});
