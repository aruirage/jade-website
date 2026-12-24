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
      s.zoom < 5 &&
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
