import { pose, view } from "./motion";
import { camera, clamp } from "./camera";
import proof from "../../Road-Trip/01-Background/index.html?raw";
const clean = new URL(
  "../../Road-Trip/01-Background/cover.png",
  import.meta.url,
).href;
const bridge = new URL(
  "../../Road-Trip/02-Storyboard/bridges.png",
  import.meta.url,
).href;

type Context = CanvasRenderingContext2D;
const cover = new URL("../../Road-Trip/01-Cover-Concept.png", import.meta.url)
  .href;
const drive = new URL("../../Road-Trip/02-Drive-Approved.png", import.meta.url)
  .href;

// The storyboard is a temporary texture atlas. Keep the original PNGs intact.
export async function textures() {
  const images = await Promise.all(
    [clean, drive, bridge, cover].map(async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      return img;
    }),
  );
  return [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
    const frame = document.createElement("canvas");
    frame.width = i && i !== 7 ? 1024 : 1672;
    frame.height = i && i !== 7 ? 512 : 941;
    const c = frame.getContext("2d")!;
    if (i === 7) {
      // Reuse the approved vector lettering and isolate the ink once at load.
      const svg = new DOMParser().parseFromString(proof, "text/html");
      const path = (node: Element) => new Path2D(node.getAttribute("d")!);
      c.save();
      c.clip(path(svg.querySelector("#ridge path")!));
      c.translate(119, 106);
      c.transform(1, 0, -Math.tan((5.7 * Math.PI) / 180), 1, 0, 0);
      c.fillStyle = "#fce8c8";
      for (const el of svg.querySelectorAll("#title path,#title use")) {
        c.save();
        c.translate(
          Number(
            el.getAttribute("x") ||
              el.getAttribute("transform")?.match(/\d+/)?.[0] ||
              0,
          ),
          0,
        );
        c.fill(
          path(el.tagName === "use" ? svg.querySelector("#O")! : el),
          "evenodd",
        );
        c.restore();
      }
      c.restore();
      const ink = document.createElement("canvas");
      ink.width = 550;
      ink.height = 235;
      const g = ink.getContext("2d")!;
      g.drawImage(images[3], -150, -153);
      const pixels = g.getImageData(0, 0, 550, 235);
      const d = pixels.data;
      for (let k = 0; k < d.length; k += 4) {
        d[k + 3] = 617 - 3 * (d[k] + d[k + 1]);
        d[k] = 14;
        d[k + 1] = 59;
        d[k + 2] = 87;
      }
      g.putImageData(pixels, 0, 0);
      c.clip(path(svg.querySelector("#ink path")!));
      c.drawImage(ink, 150, 153);
      return frame;
    }
    if (!i || i >= 4) {
      c.drawImage(images[i ? 2 : 0], 0, i ? (4 - i) * 512 : 0);
      return frame;
    }
    c.drawImage(images[1], 0, -(i - 1) * 512);
    if (i < 3) {
      c.drawImage(frame, 704, 36, 320, 16, 704, 14, 320, 21);
    } else {
      c.drawImage(frame, 707, 35, 306, 13, 707, 15, 306, 21);
    }
    return frame;
  });
}

// Build the seamless foreground once, then move it with two or three blits.
const bands = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
function foreground(frame: HTMLCanvasElement) {
  const cached = bands.get(frame);
  if (cached) return cached;
  const band = document.createElement("canvas");
  band.width = 900;
  band.height = 90;
  const g = band.getContext("2d")!;
  g.drawImage(frame, 124, 422, 900, 90, 0, 0, 900, 90);
  for (let k = 0; k < 124; k++) {
    g.globalAlpha = k / 124;
    g.drawImage(frame, k, 422, 1, 90, 776 + k, 0, 1, 90);
  }
  g.globalAlpha = 1;
  const fade = g.createLinearGradient(0, 0, 0, 45);
  fade.addColorStop(0, "transparent");
  fade.addColorStop(1, "black");
  g.globalCompositeOperation = "destination-in";
  g.fillStyle = fade;
  g.fillRect(0, 0, 900, 90);
  bands.set(frame, band);
  return band;
}
function tracking(c: Context, frame: HTMLCanvasElement, travel: number) {
  // Move the rail and grass independently behind the coupe's silhouette.
  c.save();
  c.clip(
    new Path2D(
      "M0 225 H418 L329 232 L241 248 L193 264 L173 283 L172 309 L154 314 L162 342 H0 Z M1024 225 H835 L909 258 L931 278 V315 L947 322 L941 340 H1024 Z",
    ),
  );
  const offset = Math.round(travel * 1500) % 280;
  for (let x = offset - 280; x < 1024; x += 280) {
    c.drawImage(frame, 5, 225, 140, 120, x, 225, 140, 120);
    c.save();
    c.translate(x + 280, 0);
    c.scale(-1, 1);
    c.drawImage(frame, 5, 225, 140, 120, 0, 225, 140, 120);
    c.restore();
  }
  c.restore();
  // Only the face-on spokes rotate. Leave tires, chrome and caps registered.
  for (const [x, y] of [
    [299, 349],
    [761, 350],
  ]) {
    c.save();
    c.translate(x, y);
    c.beginPath();
    c.arc(0, 0, 24, 0, Math.PI * 2);
    c.arc(0, 0, 8, 0, Math.PI * 2);
    c.clip("evenodd");
    c.rotate(-travel * 30);
    c.globalAlpha = 0.68;
    c.drawImage(frame, -x, -y);
    c.restore();
  }
  // Feather the fastest foreground band into the asphalt.
  const shift = Math.round(travel * 2400) % 900;
  const band = foreground(frame);
  for (let x = shift - 1676; x < 1024; x += 900) c.drawImage(band, x, 422);
}

// Reuse buffers throughout a gesture. Composite each full view before mixing
// so wheel and rail layers cannot bleed through the incoming car.
function buffer() {
  return document.createElement("canvas").getContext("2d")!;
}
const incoming = buffer(),
  soft = buffer();
function size(g: Context, w: number, h: number) {
  if (g.canvas.width !== w) g.canvas.width = w;
  if (g.canvas.height !== h) g.canvas.height = h;
}

export function render(
  c: Context,
  frames: HTMLCanvasElement[],
  progress: number,
  reduced: boolean,
  x = 0,
  y = 0,
) {
  const t = pose(progress, reduced);
  const { width: w, height: h } = c.canvas;
  function paint(c: Context, shot: number) {
    const frame = frames[[0, 4, 1, 5, 2, 6, 3][shot]];
    const { width, height } = frame;
    const s = shot === t.shot ? t : view(progress, shot, reduced);
    const pan = shot === 6 ? 0 : 0.085 * Math.hypot(x, y);
    const z = Math.max(w / (width - 6), h / (height - 6)) * s.zoom * (1 + pan);
    let left = clamp(
      (w - width * z) * (s.fx + x * 0.49),
      w - (width - 3) * z,
      -3 * z,
    );
    let top = clamp(
      (h - height * z) * (s.fy + y * 0.4),
      h - (height - 3) * z,
      -3 * z,
    );
    let scale = z;
    if (shot === 6) {
      const end = camera(w, h, x, y, null, 0);
      const delta = s.zoom - 1.065;
      scale = end.scale * (1 + delta / 1.065);
      left = end.left - (scale - end.scale) * 545;
      top = end.top - (scale - end.scale) * 190;
    }
    c.save();
    c.translate(left, top);
    c.scale(scale, scale);
    c.drawImage(frame, 0, 0);
    if (shot === 0 && s.title) {
      c.globalAlpha = s.title;
      if (w / h < 1.35) {
        const fit = w / (1210 * scale);
        c.translate(-left / scale, Math.max(-top / scale + 60, 100));
        c.scale(fit, fit);
      } else c.translate(0, -45 * (1 - s.title));
      c.drawImage(frames[7], 0, 0);
    }
    // The oblique wheels already contain painted motion blur. Their ellipses
    // are not concentric, so rotating a bitmap patch would bend the rim.
    if (!reduced && shot === 2) tracking(c, frame, s.travel);
    c.restore();
  }
  paint(c, t.from);
  if (t.from === t.to) return;
  size(incoming, w, h);
  paint(incoming, t.to);
  if (t.to === 1) {
    // Sweep across the door rather than duplicating the front wheel.
    const edge = (1.34 * t.mix - 0.17) * w;
    const mask = incoming.createLinearGradient(
      edge - 0.04 * w,
      0,
      edge + 0.04 * w,
      0,
    );
    mask.addColorStop(0, "black");
    mask.addColorStop(1, "transparent");
    incoming.save();
    incoming.globalCompositeOperation = "destination-in";
    incoming.fillStyle = mask;
    incoming.fillRect(0, 0, w, h);
    incoming.restore();
    c.drawImage(incoming.canvas, 0, 0);
    // Out-of-focus roadside post covers the seam between the two rooflines.
    const post = c.createLinearGradient(edge - 0.13 * w, 0, edge + 0.13 * w, 0);
    post.addColorStop(0, "#372e2300");
    post.addColorStop(0.38, "#463626f8");
    post.addColorStop(0.54, "#76543cff");
    post.addColorStop(0.67, "#ffc16cd0");
    post.addColorStop(1, "#ffdb9000");
    c.fillStyle = post;
    c.fillRect(edge - 0.13 * w, 0, 0.26 * w, h);
    return;
  }
  c.save();
  const mix = t.mix * t.mix * (3 - 2 * t.mix);
  c.globalAlpha = mix;
  c.drawImage(incoming.canvas, 0, 0);
  c.restore();

  // Blur a padded, reduced copy to avoid hard pixels and dark edges.
  const across = t.to <= 4;
  const sw = Math.ceil(w / (across ? 6 : 3)),
    sh = Math.ceil(h / 3);
  const radius = 0.7 + Math.min(w, h) * 0.003;
  const pad = Math.ceil(radius * 3);
  size(soft, sw + 2 * pad, sh + 2 * pad);
  soft.clearRect(0, 0, soft.canvas.width, soft.canvas.height);
  soft.save();
  soft.filter = "blur(" + radius + "px)";
  soft.drawImage(c.canvas, 0, 0, sw + 2 * pad, sh + 2 * pad);
  soft.restore();
  c.save();
  c.globalAlpha = Math.min(1, t.blur ** 2 * 1.15);
  c.drawImage(soft.canvas, pad, pad, sw, sh, 0, 0, w, h);
  c.restore();
}
