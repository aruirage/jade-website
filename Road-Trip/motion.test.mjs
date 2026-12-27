import assert from "node:assert/strict";
import { pose } from "../src/drive/motion.ts";
const samples = Array.from({ length: 1001 }, (_, i) => pose(i / 1000));
assert.deepEqual(
  [...new Set(samples.map((s) => s.shot))],
  [0, 1, 2, 3, 4, 5, 6],
);
for (let i = 1000; i >= 0; i--) {
  const s = pose(i / 1000);
  assert.deepEqual(s, samples[i]);
  assert.ok(
    s.zoom >= 1 &&
      s.zoom <= 6.55 &&
      s.fx >= 0 &&
      s.fx <= 1 &&
      s.fy >= 0 &&
      s.fy <= 1,
  );
  assert.equal(pose(i / 1000, true).blur, 0);
}
assert.equal(samples[0].title, 1);
assert.equal(samples[1000].zoom, 1.065);
assert.equal(samples[1000].blur, 0);

for (const [i, cut] of [0.115, 0.235, 0.433, 0.568, 0.748, 0.865].entries()) {
  const middle = pose(cut);
  assert.equal(middle.from, i);
  assert.equal(middle.to, i + 1);
  assert.ok(Math.abs(middle.mix - 0.5) < 1e-6);
  const l = pose(cut - 0.0001),
    r = pose(cut + 0.0001);
  assert.ok(r.mix - l.mix > 0 && r.mix - l.mix < 0.01);
  assert.equal(pose(cut, true).mix, 0);
}

const { followScroll } = await import("../src/drive/motion.ts");
let pos = 0;
for (let i = 0; i < 30; i++) {
  const next = followScroll(pos, 0.1, 16);
  assert.ok(next >= pos && next <= 0.1 && next - pos < 0.03);
  pos = next;
}
assert.equal(pos, 0.1);
assert.ok(followScroll(0.1, 0, 16) < 0.1);
