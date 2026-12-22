import assert from "node:assert/strict";
import { timeline } from "../src/drive/timeline.ts";
const frames = [0, 0.3, 0.6, 1].map((p) => timeline(p));
assert.deepEqual(
  frames.map(({ side, chase, cabin }) => [side, chase, cabin]),
  [
    [0, 0, 0],
    [1, 0, 0],
    [1, 1, 0],
    [1, 1, 1],
  ],
);
for (let i = 0; i <= 100; i++) {
  const { side, chase, cabin } = timeline(i / 100);
  assert.ok(side >= chase && chase >= cabin && cabin >= 0 && side <= 1);
  assert.equal(timeline(i / 100, true).approach, 0);
}
