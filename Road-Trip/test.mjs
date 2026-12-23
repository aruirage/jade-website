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

import { camera, shots } from "../src/drive/camera.ts";
for (const [w, h] of [
  [1024, 576],
  [390, 844],
  [1600, 700],
]) {
  for (const shot of Object.keys(shots)) {
    for (const d of [0, 0.4, 1]) {
      const { left, top, scale } = camera(w, h, -1, 1, shot, d);
      assert.ok(
        left < 0 &&
          top < 0 &&
          left + 1024 * scale >= w &&
          top + 512 * scale >= h,
      );
    }
  }
  assert.ok(
    camera(w, h, -1, 0, null, 0).left > camera(w, h, 1, 0, null, 0).left,
  );
}
