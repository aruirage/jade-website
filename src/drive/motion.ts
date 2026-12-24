// Cut points are normalized across the opening drive only.
const cuts = [0, 0.115, 0.235, 0.433, 0.568, 0.748, 0.865, 1];
const poses = [
  // start/end magnification, horizontal and vertical crop anchors
  [1, 1.18, 0.11, 0.73, 0.48, 0.55],
  [1.14, 1.01, 0.72, 0.52, 0.53, 0.52],
  [1.18, 1.025, 0.61, 0.38, 0.52, 0.56],
  [1.16, 1.02, 0.78, 0.52, 0.66, 0.52],
  [1.15, 3.9, 0.58, 0.679, 0.45, 0.765],
  [1.01, 2.16, 0.5, 0.525, 0.48, 0.46],
  [1.62, 1.065, 0.54, 0.5, 0.34, 0.42],
];
export function pose(progress: number, reduced = false) {
  const p = Math.max(0, Math.min(1, progress));
  const shot = cuts.slice(1, -1).filter((c) => p >= c).length;
  const u = (p - cuts[shot]) / (cuts[shot + 1] - cuts[shot]);
  const t = reduced
    ? 0
    : shot === 4
      ? u ** 3
      : shot === 5
        ? u * u
        : shot === 6
          ? 1 - (1 - u) ** 3
          : u * u * (3 - 2 * u);
  const [a, b, x0, x1, y0, y1] = poses[shot];
  const distance = Math.min(...cuts.slice(2, -1).map((c) => Math.abs(c - p)));
  return {
    shot,
    zoom: reduced ? (shot === 6 ? 1.065 : 1) : a + (b - a) * t,
    fx: reduced ? x1 : x0 + (x1 - x0) * t,
    fy: reduced ? y1 : y0 + (y1 - y0) * t,
    title: reduced ? Number(!shot) : Math.max(0, 1 - p / 0.085),
    blur: reduced ? 0 : Math.max(0, 1 - distance / 0.025) ** 2,
    wipe: reduced ? -1 : (p - cuts[1]) / 0.072 + 0.5,
    travel: reduced ? 0 : (p - cuts[shot]) / (cuts[shot + 1] - cuts[shot]),
  };
}
