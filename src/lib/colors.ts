/** Brick colours, picked per module so the same module always gets the same colour. */
export const BRICK_COLORS = [
  "tomato",
  "sun",
  "mint",
  "sky",
  "lilac",
  "pink",
] as const;
export type BrickColor = (typeof BRICK_COLORS)[number];

export function brickColor(name: string): BrickColor {
  let hash = 0;
  for (const char of name.toLowerCase())
    hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return BRICK_COLORS[Math.abs(hash) % BRICK_COLORS.length];
}
