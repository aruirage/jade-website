import { useEffect, useRef, useState } from "react";
import { render, textures } from "./render";
import "./drive.css";

const previews = {
  About: new URL("../../Road-Trip/04-About.png", import.meta.url).href,
  Projects: new URL("../../Road-Trip/03-Projects.png", import.meta.url).href,
  Resume: new URL(
    "../../Road-Trip/05-Resume-Contact-Sunset.png",
    import.meta.url,
  ).href,
};
type Section = keyof typeof previews;
const sections = Object.keys(previews) as Section[];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
function go(end: boolean) {
  window.scrollTo({
    top: end ? document.documentElement.scrollHeight : 0,
    behavior: reduced.matches ? "instant" : "smooth",
  });
}
export function Drive() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [phase, setPhase] = useState("loading");
  const [preview, setPreview] = useState<Section>();
  useEffect(() => {
    let live = true,
      raf = 0;
    const el = canvas.current!;
    const ctx = el.getContext("2d")!;
    let frames: HTMLCanvasElement[] = [];
    let position = -1;
    function draw() {
      raf = 0;
      if (!frames.length) return;
      const target = Math.min(
        1,
        Math.max(
          0,
          scrollY /
            Math.max(1, document.documentElement.scrollHeight - innerHeight),
        ),
      );
      position =
        position < 0 || reduced.matches || Math.abs(target - position) < 0.0003
          ? target
          : position + 0.16 * (target - position);
      render(ctx, frames, position, reduced.matches);
      setPhase(position < 0.04 ? "start" : position > 0.97 ? "end" : "drive");
      if (position !== target) queue();
    }
    function queue() {
      if (!raf) raf = requestAnimationFrame(draw);
    }
    function resize() {
      const dpr = Math.min(devicePixelRatio, 2, 2304 / el.clientWidth);
      el.width = Math.round(el.clientWidth * dpr);
      el.height = Math.round(el.clientHeight * dpr);
      queue();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    textures()
      .then((data) => {
        if (live) {
          frames = data;
          resize();
        }
      })
      .catch(() => {
        if (live) setPhase("error");
      });
    window.addEventListener("scroll", queue, { passive: true });
    reduced.addEventListener("change", queue);
    return () => {
      live = false;
      observer.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", queue);
      reduced.removeEventListener("change", queue);
    };
  }, []);
  function open(section: Section) {
    setPreview(section);
    dialog.current?.showModal();
    dialog.current?.scrollTo(0, 0);
  }
  return (
    <main>
      <div className="stage" data-phase={phase}>
        <canvas
          ref={canvas}
          aria-label="Jade Q — Portfolio. A red coupe drives along the coast toward a bridge."
        />
        <nav>
          {sections.map((name) => (
            <button key={name} onClick={() => open(name)}>
              {name}
              {name === "Resume" ? " ↗" : ""}
            </button>
          ))}
        </nav>
        {phase === "start" && (
          <button className="drive" onClick={() => go(true)}>
            Scroll to drive<span>↓</span>
          </button>
        )}
        {phase === "end" && (
          <>
            <button className="return" onClick={() => go(false)}>
              ← Back to start
            </button>
            {sections.map((name) => (
              <button
                className={"spot " + name}
                aria-label={"Preview " + name}
                key={name}
                onClick={() => open(name)}
              >
                <span>{name}</span>
              </button>
            ))}
          </>
        )}
        {phase === "error" && (
          <button className="drive" onClick={() => location.reload()}>
            Retry loading
          </button>
        )}
      </div>
      <dialog ref={dialog} onClose={() => setPreview(undefined)}>
        <header>
          <button onClick={() => dialog.current?.close()}>← Back to car</button>
          {preview} · Design preview
        </header>
        {preview && (
          <img src={previews[preview]} alt={preview + " storyboard"} />
        )}
      </dialog>
    </main>
  );
}
