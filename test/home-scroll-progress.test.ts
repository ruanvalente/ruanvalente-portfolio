import { expect, it } from "vitest";

import { homeScrollProgress } from "@/lib/home-scroll-progress";

it("maps a card to a reversible position rather than an entry count", () => {
  const samples = [900, 675, 560, 440];
  const entering = samples.map((top) => homeScrollProgress(top, 800, "card"));
  expect(entering).toEqual([0, 0.305, 0.88, 1]);
  const leaving = [...samples]
    .reverse()
    .map((top) => homeScrollProgress(top, 800, "card"));
  expect(leaving).toEqual([...entering].reverse());
});

it("sets the end of a short row's movement before the next starts", () => {
  const height = 844;
  const next = height * 0.92 + 5;
  const gap = 94;
  expect(homeScrollProgress(next - gap, height, "card", gap)).toBe(1);
  expect(homeScrollProgress(next, height, "card")).toBe(0);
});

it("brings the footer in before the end of the viewport", () => {
  expect(homeScrollProgress(650, 900, "footer")).toBe(1);
  expect(homeScrollProgress(650, 900, "section")).toBeLessThan(1);
});
