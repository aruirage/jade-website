// Cut points are normalized across the opening drive only.
const cuts = [0, 0.115, 0.235, 0.433, 0.568, 0.748, 0.865, 1];
const poses = [
  // start/end magnification, horizontal and vertical crop anchors
  [1, 1.18, 0.11, 0.73, 0.48, 0.55],
  [1.14, 1.01, 0.72, 0.52, 0.53, 0.52],
  [1.18, 1.025, 0.61, 0.38, 0.52, 0.56],
  [1.16, 1.02, 0.78, 0.52, 0.66, 0.52],
  [1.12, 6.55, 0.58, 0.665, 0.45, 0.745],
  [1.01, 2.48, 0.5, 0.525, 0.48, 0.535],
  [1.38, 1.065, 0.54, 0.5, 0.34, 0.42],
];
const widths = [0, 0.035, 0.041, 0.045, 0.042, 0.044, 0.038, 0];
const smooth = (v: number) => v * v * (3 - 2 * v);
export function pose(progress: number, reduced = false) {
  const p = Math.max(0, Math.min(1, progress));
  const shot = cuts.slice(1, -1).filter((c) => p >= c).length;
  const boundary = reduced
    ? -1
    : cuts.findIndex((cut, i) => Math.abs(p - cut) < widths[i]);
  const from = boundary < 0 ? shot : boundary - 1;
  const to = boundary < 0 ? shot : boundary;
  const mix =
    boundary < 0
      ? 0
      : smooth(0.5 + (p - cuts[boundary]) / (2 * widths[boundary]));
  return {
    shot,
    from,
    to,
    mix,
    blur: 4 * mix * (1 - mix),
    ...view(p, shot, reduced),
  };
}

export function view(p: number, shot: number, reduced = false) {
  const start = cuts[shot] - widths[shot],
    end = cuts[shot + 1] + widths[shot + 1];
  const u = Math.max(0, Math.min(1, (p - start) / (end - start)));
  const chase =
    shot === 4 ? Math.min(1, (p - start) / (cuts[5] + 0.014 - start)) : 0;
  const t = reduced
    ? 0
    : shot === 4
      ? smooth(chase ** 2.5)
      : shot === 6
        ? 1 - (1 - u) ** 3
        : smooth(u);
  const [a, b, x0, x1, y0, y1] = poses[shot];
  return {
    zoom: reduced ? (shot === 6 ? 1.065 : 1) : a + (b - a) * t,
    fx: reduced ? x1 : x0 + (x1 - x0) * t,
    fy: reduced ? y1 : y0 + (y1 - y0) * t,
    title: reduced ? Number(!shot) : Math.max(0, 1 - p / 0.085),
    travel: reduced ? 0 : u,
  };
}

// Filter wheel ticks independently of refresh rate and settle at the exact
// requested frame, including when the user reverses halfway through a cut.
export function followScroll(current: number, target: number, dt: number) {
  const gap = target - current;
  if (Math.abs(gap) < 0.00025) return target;
  const step = Math.max(1, Math.min(32, dt));
  const delta = gap * (1 - Math.exp(-step / 58));
  return current + Math.sign(delta) * Math.min(Math.abs(delta), step * 0.00145);
}
