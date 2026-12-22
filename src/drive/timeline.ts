function ramp(p: number, start: number, end: number) {
  const x = Math.max(0, Math.min(1, (p - start) / (end - start)));
  return x * x * (3 - 2 * x);
}
export function timeline(p: number, reduced = false) {
  return {
    side: ramp(p, 0.09, 0.19),
    chase: ramp(p, 0.39, 0.49),
    cabin: ramp(p, 0.76, 0.9),
    launch: reduced ? 0 : ramp(p, 0, 0.2),
    travel: reduced ? 0.5 : ramp(p, 0.09, 0.49),
    approach: reduced
      ? 0
      : ramp(p, 0.4, 0.72) * 0.28 + ramp(p, 0.67, 0.91) * 4.5,
    settle: reduced ? 1 : ramp(p, 0.75, 1),
  };
}
