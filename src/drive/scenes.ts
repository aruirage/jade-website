import { camera, type Shot } from "./camera";
const projects = new URL("../../Road-Trip/03-Projects.png", import.meta.url)
  .href;
const about = new URL("../../Road-Trip/04-About.png", import.meta.url).href;
const last = new URL(
  "../../Road-Trip/05-Resume-Contact-Sunset.png",
  import.meta.url,
).href;
export async function loadScenes() {
  const [p, a, r] = await Promise.all(
    [projects, about, last].map(async (src) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      return image;
    }),
  );
  return {
    Projects: [p, 512],
    About: [a, 512],
    Resume: [r, 0],
    Contact: [r, 512],
    album: [a, 1024],
    case: [p, 1024],
  } as const;
}
type Scenes = Awaited<ReturnType<typeof loadScenes>>;
export function interior(
  c: CanvasRenderingContext2D,
  frame: HTMLCanvasElement,
  scenes: Scenes,
  shot: Shot | null,
  depth: number,
  x: number,
  y: number,
  detail: number,
) {
  const { width: w, height: h } = c.canvas;
  const { left, top, scale } = camera(w, h, x, y, shot, depth);
  c.save();
  c.translate(left, top);
  c.scale(scale, scale);
  c.drawImage(frame, 0, 0);
  c.restore();
  if (!shot || depth <= 0.58) return;
  const alpha = Math.min(1, (depth - 0.58) / 0.42);
  const [img, row] = scenes[shot];
  c.save();
  c.globalAlpha = alpha;
  const z = Math.max(w / 1016, h / 450) * (1.1 - 0.1 * alpha + detail * 0.2);
  const center = shot === "Resume" ? 565 : shot === "Projects" ? 490 : 512;
  const dx = Math.max(
    w - 1020 * z,
    Math.min(-4 * z, w / 2 - center * z - (1020 * z - w) * x * 0.38),
  );
  c.drawImage(
    img,
    3,
    row + 52,
    1018,
    456,
    dx + 3 * z,
    (h - 456 * z) * (0.5 + y * 0.45),
    1018 * z,
    456 * z,
  );
  c.restore();
  if (!detail) return;
  const [paper, start] = shot === "About" ? scenes.album : scenes.case;
  c.save();
  c.globalAlpha = detail;
  c.fillStyle = "#fbe6ca";
  c.fillRect(0, 0, w, h);
  const fit = Math.min(w / 1018, h / 452) * (1.18 - detail * 0.18);
  c.translate(w / 2, h / 2 + (1 - detail) * h * 0.25);
  c.rotate((1 - detail) * -0.09);
  c.drawImage(
    paper,
    3,
    start + 55,
    1018,
    452,
    -509 * fit,
    -226 * fit,
    1018 * fit,
    452 * fit,
  );
  c.restore();
}
