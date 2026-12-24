import { pose } from "./motion";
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
  for (const [x, y] of [
    [300, 349],
    [761, 350],
  ]) {
    c.save();
    c.translate(x, y);
    c.rotate(-travel * 25);
    c.beginPath();
    c.arc(0, 0, 44, 0, Math.PI * 2);
    c.clip();
    c.drawImage(frame, -x, -y);
    c.restore();
  }
  // Feather the fastest foreground band into the asphalt.
  const shift = Math.round(travel * 2400) % 900;
  const band = foreground(frame);
  for (let x = shift - 1676; x < 1024; x += 900) c.drawImage(band, x, 422);
}

function rim(
  c: Context,
  frame: HTMLCanvasElement,
  x: number,
  y: number,
  rx: number,
  ry: number,
  angle: number,
) {
  c.save();
  c.translate(x, y);
  c.scale(rx, ry);
  c.beginPath();
  c.arc(0, 0, 1, 0, 2 * Math.PI);
  c.clip();
  c.rotate(angle);
  c.scale(1 / rx, 1 / ry);
  c.drawImage(frame, -x, -y);
  c.restore();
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
  function paint(shot: number) {
    const frame = frames[[0, 4, 1, 5, 2, 6, 3][shot]];
    const { width, height } = frame;
    const s = shot === t.shot ? t : pose(shot === 0 ? 0.114999 : 0.115);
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
    if (!reduced) {
      if (shot === 1) rim(c, frame, 304, 462, 38, 52, -s.travel * 9);
      if (shot === 2) tracking(c, frame, s.travel);
      if (shot === 3) {
        rim(c, frame, 510, 376, 23, 40, -s.travel * 16);
        rim(c, frame, 305, 316, 10, 25, -s.travel * 16);
      }
    }
    c.restore();
  }
  if (t.wipe > 0 && t.wipe < 1) {
    // A passing guardrail support hides the change of driver at the window.
    const r = w * 0.064,
      edge = (w + 4 * r) * t.wipe - 2 * r;
    paint(0);
    c.save();
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(edge + r, 0);
    c.lineTo(edge - r, h);
    c.lineTo(0, h);
    c.clip();
    paint(1);
    c.restore();
    c.save();
    c.transform(1, 0, (-2 * r) / h, 1, edge + r, 0);
    const g = c.createLinearGradient(-r, 0, r, 0);
    for (const [n, color] of [
      [0, "#42332700"],
      [0.19, "#45382f"],
      [0.52, "#473932"],
      [0.71, "#977351"],
      [0.8, "#ffda92"],
      [1, "#ffda9200"],
    ] as const)
      g.addColorStop(n, color);
    c.fillStyle = g;
    c.fillRect(-r, 0, 2 * r, h);
    c.restore();
  } else paint(t.shot);
  if (t.blur > 0) {
    // Short shutter trails follow the pan, then converge on the rear window.
    const dx = w * t.blur * (progress < 0.6 ? 0.038 : 0.023);
    const dy = progress < 0.6 ? 0 : h * t.blur * 0.023;
    c.save();
    c.globalAlpha = 0.34 * t.blur;
    for (let i = 1; i <= 3; i++)
      c.drawImage(c.canvas, -dx * i, -dy * i, w + 2 * dx * i, h + 2 * dy * i);
    c.restore();
  }
}
