export const COMPARISON_ASPECTS = ["2 / 1", "1.92 / 1", "4 / 3", "1.46 / 1", "3 / 2", "2 / 1"] as const;

export function comparisonImage(index: number, side: "before" | "after") {
  return `/images/marketing/case-${index + 1}-${side}.webp`;
}