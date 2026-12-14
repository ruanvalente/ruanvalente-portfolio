import { expect, it } from "vitest";

import { pickOpeningQuote } from "@/lib/portfolio-opening";

it("allows any opening quote on the first visit", () => {
  expect(pickOpeningQuote(5, -1, 0)).toBe(0);
  expect(pickOpeningQuote(5, -1, 0.99)).toBe(4);
});

it("omits the most recent quote without biasing the remaining ones", () => {
  const samples = [0, 0.25, 0.5, 0.75];
  expect(samples.map((sample) => pickOpeningQuote(5, 2, sample))).toEqual([
    0, 1, 3, 4,
  ]);
  expect(samples.map((sample) => pickOpeningQuote(5, 0, sample))).toEqual([
    1, 2, 3, 4,
  ]);
  expect(samples.map((sample) => pickOpeningQuote(5, 4, sample))).toEqual([
    0, 1, 2, 3,
  ]);
});

it("treats invalid storage as absent", () => {
  expect(pickOpeningQuote(5, NaN, 0.6)).toBe(3);
  expect(pickOpeningQuote(5, 9, 0.2)).toBe(1);
});
