import { timeline } from "./timeline";

type Context = CanvasRenderingContext2D;
const cover = new URL("../../Road-Trip/01-Cover-Concept.png", import.meta.url)
  .href;
const drive = new URL("../../Road-Trip/02-Drive-Approved.png", import.meta.url)
  .href;

// The storyboard is a temporary texture atlas. Keep the original PNGs intact.
export async function textures() {
  const images = await Promise.all(
    [cover, drive].map(async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      return img;
    }),
  );
  return [0, 1, 2, 3].map((i) => {
    const frame = document.createElement("canvas");
    const w = (frame.width = i ? 1024 : 1672);
    const h = (frame.height = i ? 512 : 941);
    const c = frame.getContext("2d")!;
    c.drawImage(images[i ? 1 : 0], 0, i ? (i - 1) * 512 : 0, w, h, 0, 0, w, h);
    // Use adjacent sky and paintwork behind the live HTML controls.
    if (!i) {
      c.drawImage(frame, 205, 0, 203, 87, 0, 0, 203, 87);
      c.drawImage(frame, 906, 0, 184, 54, 1090, 0, 582, 54);
      c.drawImage(frame, 753, 777, 169, 73, 753, 851, 169, 73);
    } else if (i < 3) {
      c.drawImage(frame, 704, 36, 320, 16, 704, 14, 320, 21);
    } else {
      c.drawImage(frame, 707, 35, 306, 13, 707, 15, 306, 21);
    }
    return frame;
  });
}

function tracking(c: Context, frame: HTMLCanvasElement, travel: number) {
  // Move the rail and grass independently behind the coupe's silhouette.
  c.save();
  c.clip(
    new Path2D(
      "M0 225 H270 V245 L174 267 L151 308 L162 342 H0 Z M1024 225 H912 L936 270 V312 L950 340 H1024 Z",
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
  for (let y = 422; y < 512; y += 5) {
    c.globalAlpha = Math.min(1, (y - 422) / 45);
    const alpha = c.globalAlpha;
    for (const x of [shift - 900, shift, shift + 900]) {
      c.globalAlpha = alpha;
      c.drawImage(frame, 124, y, 900, 5, x + 124, y, 900, 5);
      for (let k = 0; k < 124; k += 4) {
        c.globalAlpha = (alpha * k) / 124;
        c.drawImage(frame, k, y, 4, 5, x + k, y, 4, 5);
      }
    }
  }
}

export function render(
  c: Context,
  frames: HTMLCanvasElement[],
  progress: number,
  reduced: boolean,
  x = 0,
  y = 0,
) {
  const t = timeline(progress, reduced);
  const { width: w, height: h } = c.canvas;
  const opacity = [1, t.side, t.chase, t.cabin, 0];
  const zoom = [
    1 + t.launch * 0.24,
    1.14 - 0.12 * t.travel,
    1 + t.approach,
    1.26 - 0.195 * t.settle,
  ];
  frames.forEach((frame, i) => {
    if (!opacity[i] || opacity[i + 1] === 1) return;
    const { width, height } = frame;
    const scale =
      Math.max(w / (width - 4), h / (height - 6)) *
      zoom[i] *
      (i === 3 ? 1 : 1 + 0.09 * Math.hypot(x, y));
    const focusX = [0.11 + 0.7 * t.launch, 0.57, 0.636, 0.5][i];
    const focusY = [0.48, 0.5, 0.66, 0.42][i];
    c.save();
    c.globalAlpha = opacity[i];
    c.translate(
      (w - width * scale) * Math.max(0.01, Math.min(0.99, focusX + x * 0.49)),
      (h - height * scale) * Math.max(0.02, Math.min(0.98, focusY + y * 0.4)),
    );
    c.scale(scale, scale);
    c.drawImage(frame, 0, 0);
    if (i === 1 && !reduced && opacity[i] === 1) tracking(c, frame, t.travel);
    c.restore();
  });
}
