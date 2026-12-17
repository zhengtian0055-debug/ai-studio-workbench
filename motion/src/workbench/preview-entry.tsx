import React, { useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Player, type PlayerRef } from "@remotion/player";
import { EXISTING_COMPOSITIONS } from "./registry";
import { GENERATED_COMPOSITIONS } from "./generated-registry";

declare global {
  interface Window {
    __MOTION_PREVIEW__?: {
      id: string;
      found: boolean;
      title?: string;
      source?: string;
      durationInFrames?: number;
    };
  }
}

const ALL = [...EXISTING_COMPOSITIONS, ...GENERATED_COMPOSITIONS];
const params = new URLSearchParams(window.location.search);
const id = params.get("id") || "";
const initialBg = params.get("bg") || "checker";
const initialSpeed = (() => {
  const v = Number(params.get("speed"));
  return [0.5, 1, 1.5, 2].includes(v) ? v : 1;
})();
const comp = ALL.find((c) => c.id === id);
const rootEl = document.getElementById("root");

function stageBackground(bg: string): React.CSSProperties {
  if (bg === "black") return { background: "#000000" };
  if (bg === "light") return { background: "#e5e7eb" };
  return {
    background: "repeating-conic-gradient(#232832 0% 25%, #171b22 0% 50%) 50% / 26px 26px",
  };
}

const clampFrame = (n: number, total: number) => Math.max(0, Math.min(total - 1, Math.round(Number.isFinite(n) ? n : 0)));

const PreviewApp: React.FC<{ comp: any; autoplay: boolean }> = ({ comp, autoplay }) => {
  const playerRef = useRef<PlayerRef>(null);
  const [bg, setBg] = useState(initialBg);
  const [speed, setSpeed] = useState(initialSpeed);
  const [loop, setLoop] = useState(true);
  const Component = comp.component;
  const total = comp.durationInFrames;

  const postState = useCallback(
    (extra?: Record<string, unknown>) => {
      const p = playerRef.current;
      const msg = {
        source: "ai-studio-preview",
        type: "motion:state",
        id: comp.id,
        found: true,
        title: comp.title,
        durationInFrames: total,
        fps: comp.fps,
        frame: p ? p.getCurrentFrame() : 0,
        playing: p ? p.isPlaying() : false,
        speed,
        bg,
        loop,
        ...(extra || {}),
      };
      try {
        if (window.parent && window.parent !== window) window.parent.postMessage(msg, "*");
      } catch {
        /* parent unreachable */
      }
    },
    [comp.id, comp.title, total, comp.fps, speed, bg, loop],
  );

  useEffect(() => {
    postState({ ready: true });
  }, [postState]);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      const d = e.data;
      if (!d || d.source !== "ai-studio-host" || d.type !== "motion:cmd") return;
      const p = playerRef.current;
      if (!p) return;
      switch (d.cmd) {
        case "play":
          p.play();
          break;
        case "pause":
          p.pause();
          break;
        case "toggle":
          p.toggle();
          break;
        case "seek":
          p.seekTo(clampFrame(Number(d.frame), total));
          break;
        case "step": {
          p.pause();
          p.seekTo(clampFrame(p.getCurrentFrame() + (Number(d.delta) || 0), total));
          break;
        }
        case "restart":
          p.seekTo(0);
          p.play();
          break;
        case "speed": {
          const v = Number(d.value);
          if ([0.5, 1, 1.5, 2].includes(v)) setSpeed(v);
          break;
        }
        case "bg":
          if (["checker", "black", "light"].includes(d.value)) setBg(d.value);
          break;
        case "loop":
          setLoop(Boolean(d.value));
          break;
        default:
          break;
      }
      requestAnimationFrame(() => postState());
      window.setTimeout(() => postState(), 90);
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [postState, total]);

  useEffect(() => {
    const p = playerRef.current;
    if (!p) return;
    let last = 0;
    let raf = 0;
    const tick = (now: number) => {
      if (now - last > 60) {
        last = now;
        postState();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const push = () => postState();
    p.addEventListener("seeked", push);
    p.addEventListener("play", push);
    p.addEventListener("pause", push);
    p.addEventListener("ended", push);
    return () => {
      cancelAnimationFrame(raf);
      p.removeEventListener("seeked", push);
      p.removeEventListener("play", push);
      p.removeEventListener("pause", push);
      p.removeEventListener("ended", push);
    };
  }, [postState]);

  return (
    <div className="stage" style={stageBackground(bg)} data-bg={bg}>
      <div
        className="player-wrap"
        style={{
          aspectRatio: `${comp.width} / ${comp.height}`,
          width: `min(100vw, calc(100vh * ${comp.width} / ${comp.height}))`,
        }}
      >
        <Player
          ref={playerRef}
          component={Component}
          durationInFrames={total}
          fps={comp.fps}
          compositionWidth={comp.width}
          compositionHeight={comp.height}
          controls
          loop={loop}
          autoPlay={autoplay}
          playbackRate={speed}
          style={{ width: "100%", height: "100%" }}
        />
      </div>
    </div>
  );
};

if (!comp) {
  window.__MOTION_PREVIEW__ = { id, found: false };
  if (rootEl) {
    createRoot(rootEl).render(<div className="missing">未找到动画组合：{id || "（空）"}</div>);
  }
} else {
  window.__MOTION_PREVIEW__ = {
    id: comp.id,
    found: true,
    title: comp.title,
    source: comp.source,
    durationInFrames: comp.durationInFrames,
  };
  if (rootEl) {
    createRoot(rootEl).render(<PreviewApp comp={comp} autoplay={params.get("autoplay") === "1"} />);
  }
}