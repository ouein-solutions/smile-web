export const COMPARISON_ASPECTS = ["2 / 1", "1.92 / 1", "4 / 3", "1.46 / 1", "3 / 2", "2 / 1"] as const;
export const PREVIEW_ASSET_NAME = /^case-[1-6]-(before|after)\.webp$/;

export function comparisonFilename(index: number, side: "before" | "after") {
  return `case-${index + 1}-${side}.webp`;
}

export function comparisonImage(index: number, side: "before" | "after") {
  return `/api/marketing-preview/${comparisonFilename(index, side)}`;
}