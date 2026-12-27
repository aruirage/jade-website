import { useEffect, useRef, useState } from "react";
import { textures, render } from "./render";
import { shots, camera, clamp, type Shot } from "./camera";
import { loadScenes, interior } from "./scenes";
import "./drive.css";
import { placeRadio, Radio } from "./Radio";
import { followScroll } from "./motion";

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const sections = Object.keys(shots) as Shot[];
function go(end: boolean) {
  window.scrollTo({
    top: end ? document.documentElement.scrollHeight : 0,
    behavior: reduced.matches ? "instant" : "smooth",
  });
}
export function Drive() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const controls = useRef({
    open: (_s: Shot | null) => {},
    back: () => {},
    detail: () => {},
  });
  const [phase, setPhase] = useState("loading");
  const [active, setActive] = useState<Shot | null>(null);
  const [paper, setPaper] = useState(false);
  useEffect(() => {
    const el = canvas.current!,
      stage = el.parentElement!,
      ctx = el.getContext("2d")!;
    let live = true,
      raf = 0,
      position = -1,
      x = 0,
      y = 0,
      tx = 0,
      ty = 0,
      depth = 0,
      detail = 0;
    let current: Shot | null = null,
      requested: Shot | null = null,
      expanded = false;
    let frames: HTMLCanvasElement[] = [],
      scenes: Awaited<ReturnType<typeof loadScenes>>;
    let drag: {
      id: number;
      x: number;
      y: number;
      tx: number;
      ty: number;
      scroll: number;
      inside: boolean;
    } | null = null;
    let moved = false;
    const max = () =>
      Math.max(1, document.documentElement.scrollHeight - innerHeight);
    function queue() {
      if (!raf && live) raf = requestAnimationFrame(draw);
    }
    function ease(v: number, t: number, speed: number) {
      if (reduced.matches || Math.abs(v - t) < 0.0005) return t;
      queue();
      return v + (t - v) * speed;
    }
    let lastDraw = 0;
    function draw(now: number) {
      raf = 0;
      if (!frames.length) return;
      const target = clamp(scrollY / max(), 0, 1);
      position =
        position < 0 || reduced.matches
          ? target
          : followScroll(position, target, now - lastDraw);
      lastDraw = now;
      if (position !== target) queue();
      x = ease(x, tx, 0.24);
      y = ease(y, ty, 0.24);
      detail = ease(detail, expanded ? 1 : 0, 0.13);
      if (!detail)
        depth = ease(
          depth,
          current && current === requested && position === 1 ? 1 : 0,
          0.105,
        );
      if (depth === 0 && current !== requested) {
        current = requested;
        setActive(current);
        queue();
      }
      const inside = position === 1;
      setPhase(inside ? "end" : position < 0.04 ? "start" : "drive");
      if (!inside) {
        render(ctx, frames, position, reduced.matches, x, y);
        return;
      }
      interior(ctx, frames[3], scenes, current, depth, x, y, detail);
      const { scale, left, top } = camera(
        el.clientWidth,
        el.clientHeight,
        x,
        y,
        null,
        0,
      );
      placeRadio(stage, left, top, scale);
      for (const name of sections) {
        const button = stage.querySelector<HTMLElement>("." + name);
        if (!button) continue;
        const [cx, cy, w, h] = shots[name];
        Object.assign(button.style, {
          left: left + scale * cx + "px",
          top: top + scale * cy + "px",
          width: w * scale + "px",
          height: h * scale + "px",
        });
      }
    }
    function open(name: Shot | null) {
      requested = name;
      expanded = false;
      setPaper(false);
      tx = ty = 0;
      if (name) window.scrollTo(0, max());
      queue();
    }
    function back() {
      if (expanded) {
        expanded = false;
        setPaper(false);
        queue();
      } else open(null);
    }
    controls.current = {
      open,
      back,
      detail: () => {
        expanded = true;
        setPaper(true);
        queue();
      },
    };
    function scroll() {
      if (scrollY < max() - 1 && requested) open(null);
      queue();
    }
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") back();
    }
    function down(e: PointerEvent) {
      if (
        !e.isPrimary ||
        e.button !== 0 ||
        (e.target as Element).closest("nav,.return,.drive")
      )
        return;
      moved = false;
      drag = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        tx,
        ty,
        scroll: scrollY,
        inside: position === 1,
      };
    }
    function move(e: PointerEvent) {
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      if (!moved && Math.hypot(dx, dy) < 4) return;
      if (!moved) {
        stage.setPointerCapture(e.pointerId);
        stage.classList.add("moving");
        moved = true;
      }
      tx = clamp(drag.tx - (dx * 3) / el.clientWidth, -1, 1);
      ty = clamp(drag.ty - (dy * 3) / el.clientHeight, -1, 1);
      if (!drag.inside && !current)
        window.scrollTo(0, drag.scroll - (dy * max()) / el.clientHeight);
      queue();
    }
    function up() {
      drag = null;
      stage.classList.remove("moving");
    }
    function click(e: MouseEvent) {
      if (moved && e.detail) {
        e.stopPropagation();
        e.preventDefault();
        moved = false;
      }
    }
    function resize() {
      const dpr = Math.min(devicePixelRatio, 2, 2304 / el.clientWidth);
      el.width = Math.round(el.clientWidth * dpr);
      el.height = Math.round(el.clientHeight * dpr);
      queue();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    Promise.all([textures(), loadScenes()])
      .then(([f, s]) => {
        if (live) {
          frames = f;
          scenes = s;
          resize();
        }
      })
      .catch(() => {
        if (live) setPhase("error");
      });
    const abort = new AbortController(),
      opts = { signal: abort.signal };
    window.addEventListener("scroll", scroll, opts);
    window.addEventListener("keydown", key, opts);
    stage.addEventListener("pointerdown", down, opts);
    stage.addEventListener("pointermove", move, opts);
    window.addEventListener("pointerup", up, opts);
    window.addEventListener("pointercancel", up, opts);
    stage.addEventListener("click", click, { ...opts, capture: true });
    return () => {
      live = false;
      abort.abort();
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <main>
      <div
        className="stage"
        data-phase={phase}
        data-shot={active}
        data-paper={paper}
      >
        <canvas
          ref={canvas}
          aria-label="Drag to look around the coast road and car"
        />
        <Radio inside={phase === "end" && !active} />
        <nav>
          {sections.slice(0, 3).map((name) => (
            <button
              key={name}
              aria-pressed={name === active}
              onClick={() => controls.current.open(name)}
            >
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
        {phase === "end" && !active && (
          <>
            <button
              className="return"
              onClick={() => {
                controls.current.open(null);
                go(false);
              }}
            >
              ← Back to start
            </button>
            <div className="hint">↔ Drag to look around</div>
          </>
        )}
        {sections.map((name) => (
          <button
            hidden={phase !== "end" || !!active}
            className={"spot " + name}
            key={name}
            aria-label={name}
            onClick={() => controls.current.open(name)}
          >
            <span>{name}</span>
          </button>
        ))}
        {active && (
          <>
            <button
              className="return back"
              onClick={() => controls.current.back()}
            >
              ←{" "}
              {paper
                ? active === "Projects"
                  ? "All projects"
                  : "Mirror"
                : "Back to car"}
            </button>
            {!paper && (active === "Projects" || active === "About") && (
              <button
                className="explore"
                aria-label={active === "Projects" ? "View case" : "About me"}
                onClick={() => controls.current.detail()}
              >
                {active === "About" && <span>About me ↗</span>}
              </button>
            )}
            {!paper && (active === "Resume" || active === "Contact") && (
              <div className="hint">
                {active === "Resume"
                  ? "PDF coming soon"
                  : "Email address pending"}
              </div>
            )}
          </>
        )}
        {phase === "error" && (
          <button className="drive" onClick={() => location.reload()}>
            Retry loading
          </button>
        )}
      </div>
    </main>
  );
}
