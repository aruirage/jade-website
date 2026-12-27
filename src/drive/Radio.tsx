import { useEffect, useRef, useState } from "react";
import "./radio.css";

const track = new URL("./audio/coast-fm.m4a", import.meta.url).href;

export function placeRadio(
  stage: HTMLElement,
  left: number,
  top: number,
  scale: number,
) {
  const x = left + 518 * scale,
    y = top + 434 * scale;
  stage.style.setProperty("--dial-x", x + "px");
  stage.style.setProperty("--dial-y", y + "px");
  stage.style.setProperty("--dial-size", 196 * scale + "px");
  stage.toggleAttribute(
    "data-radio-away",
    x < 40 || x > stage.clientWidth - 40 || y > stage.clientHeight - 20,
  );
}

export function Radio({
  inside,
  zh = false,
}: {
  inside: boolean;
  zh?: boolean;
}) {
  const player = useRef<HTMLAudioElement>(null);
  const fade = useRef(0);
  const request = useRef(0);
  const [state, setState] = useState<"off" | "tuning" | "on" | "error">("off");
  const on = state === "on",
    busy = state === "tuning";
  useEffect(() => {
    const a = player.current!;
    return () => {
      request.current++;
      cancelAnimationFrame(fade.current);
      a.pause();
    };
  }, []);
  function volume(a: HTMLAudioElement, target: number, duration: number) {
    const start = performance.now(),
      initial = a.volume;
    function tick(now: number) {
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      a.volume = initial + (target - initial) * t;
      if (t < 1) fade.current = requestAnimationFrame(tick);
      else if (!target) a.pause();
    }
    fade.current = requestAnimationFrame(tick);
  }
  async function toggle() {
    const a = player.current!;
    const key = ++request.current;
    cancelAnimationFrame(fade.current);
    if (on || busy) {
      setState("off");
      if (busy) a.pause();
      else volume(a, 0, 180);
      return;
    }
    if (a.error) a.load();
    if (a.paused) a.volume = 0;
    setState("tuning");
    try {
      await a.play();
      if (key !== request.current) return;
      setState("on");
      volume(a, 0.56, 580);
    } catch {
      if (key === request.current) setState("error");
    }
  }
  const retry = zh ? "重试" : "Retry";
  const label =
    state === "error"
      ? zh
        ? "重试播放"
        : "Retry radio"
      : busy
        ? zh
          ? "调频中…"
          : "Tuning…"
        : on
          ? zh
            ? "暂停音乐"
            : "Pause music"
          : zh
            ? "播放音乐"
            : "Play music";
  const controls = { "aria-label": label, "aria-pressed": on, onClick: toggle };
  return (
    <>
      <audio
        ref={player}
        src={track}
        preload="none"
        loop
        onPause={() => {
          if (player.current?.paused) setState((s) => (s === "on" ? "off" : s));
        }}
      />
      <button
        className="radio-dial"
        hidden={!inside}
        data-radio={state}
        {...controls}
      >
        <span className="radio-glass">
          <i />
          <b>
            {on ? "98.6 FM" : busy ? "···" : state === "error" ? retry : "▶ FM"}
          </b>
        </span>
        <span className="radio-knob" />
        <span className="radio-label">{label}</span>
      </button>
      {(inside || on || busy || state === "error") && (
        <button className="radio-mini" data-inside={inside} {...controls}>
          <span aria-hidden="true">{on ? "Ⅱ" : "▶"}</span>{" "}
          {state === "error" ? retry : "98.6 FM"}
        </button>
      )}
    </>
  );
}
