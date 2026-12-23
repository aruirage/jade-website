export const shots = {
  About: [517, 57, 210, 58, 4.25],
  Projects: [517, 342, 174, 102, 4],
  Resume: [804, 357, 338, 114, 2],
  Contact: [841, 437, 102, 45, 3.8],
} as const;
export type Shot = keyof typeof shots;
export const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));
export function camera(
  w: number,
  h: number,
  x: number,
  y: number,
  shot: Shot | null,
  depth: number,
) {
  const [cx, cy, , , magnification] = shots[shot ?? "Projects"];
  const scale =
    Math.max(w / 1020, h / 506) * (1.065 + (magnification - 1.065) * depth);
  const left = clamp(
    (w - 1024 * scale) * (0.5 + x * 0.49) * (1 - depth) +
      (w / 2 - cx * scale) * depth,
    w - 1021 * scale,
    -3 * scale,
  );
  const top = clamp(
    (h - 512 * scale) * (0.42 + y * 0.4) * (1 - depth) +
      (h / 2 - cy * scale) * depth,
    h - 509 * scale,
    -3 * scale,
  );
  return { scale, left, top };
}
