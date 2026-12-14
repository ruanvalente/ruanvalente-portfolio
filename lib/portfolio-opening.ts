export const openingCopy = {
  en: {
    skip: "Skip opening",
    label: "Engineering notes",
    source: "Source",
  },
  "pt-BR": {
    skip: "Pular abertura",
    label: "Notas de engenharia",
    source: "Fonte",
  },
} as const;

export const openingQuoteKey = "portfolio-opening-quote";
export const openingScrollLimit = 72;

export function pickOpeningQuote(
  length: number,
  previous: number,
  sample: number
) {
  if (
    !Number.isInteger(previous) ||
    previous < 0 ||
    previous >= length ||
    length < 2
  ) {
    return Math.floor(sample * length);
  }

  const candidate = Math.floor(sample * (length - 1));
  return candidate < previous ? candidate : candidate + 1;
}
