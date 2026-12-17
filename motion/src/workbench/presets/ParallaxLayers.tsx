import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BLUE_DEEP, BLUE_PALE, BLUE_SOFT, EASE, INK, SANS, p } from "./common";

const W = 1080;
const H = 1920;

type Props = { title?: string; sub?: string };

type Layer = { base: number; a1: number; a2: number; k1: number; k2: number; speed: number; color: string; opacity?: number };

// 远→近，速度递增
const LAYERS: Layer[] = [
  { base: 1040, a1: 70, a2: 22, k1: 2, k2: 5, speed: 0.6, color: "#D8E5FF" },
  { base: 1160, a1: 95, a2: 30, k1: 3, k2: 7, speed: 1.6, color: BLUE_SOFT },
  { base: 1300, a1: 120, a2: 36, k1: 2, k2: 9, speed: 3.2, color: BLUE_DEEP },
  { base: 1480, a1: 90, a2: 40, k1: 4, k2: 11, speed: 5.5, color: "#0F2A7A" },
];

const hillPath = (l: Layer, offset: number) => {
  const pts: string[] = [];
  for (let x = 0; x <= W; x += 24) {
    const xx = x + offset;
    const y =
      l.base +
      Math.sin((xx / W) * Math.PI * 2 * l.k1) * l.a1 +
      Math.sin((xx / W) * Math.PI * 2 * l.k2 + 1.3) * l.a2;
    pts.push(`${x === 0 ? "M" : "L"} ${x} ${y.toFixed(1)}`);
  }
  return `${pts.join(" ")} L ${W} ${H} L 0 ${H} Z`;
};

/**
 * 多层视差：天空、太阳、四层山丘以不同速度横向漂移，标题以更慢的速度反向轻移，形成纵深感。
 */
export const ParallaxLayers: React.FC<Props> = ({ title = "慢一点，也没关系", sub = "骑行在路上" }) => {
  const frame = useCurrentFrame();
  const titleIn = p(frame, 6, 30, EASE);
  const drift = frame / 30;

  return (
    <AbsoluteFill style={{ fontFamily: SANS, overflow: "hidden", background: "linear-gradient(180deg, #CFE0FF 0%, #EAF1FF 42%, #FFFFFF 70%)" }}>
      {/* 太阳 */}
      <div
        style={{
          position: "absolute",
          left: 660 + drift * 3,
          top: 520 + Math.sin(drift / 2) * 6,
          width: 220,
          height: 220,
          borderRadius: "50%",
          background: "radial-gradient(circle, #FFFFFF 0%, #FFF6D6 55%, rgba(255,241,200,0) 72%)",
          boxShadow: "0 0 120px 60px rgba(255,240,200,0.55)",
        }}
      />
      {/* 云 */}
      {[{ x: 120, y: 420, s: 1, v: 12 }, { x: 640, y: 300, s: 0.7, v: 18 }, { x: 260, y: 760, s: 0.55, v: 24 }].map((c, i) => {
        const x = ((c.x + drift * c.v) % 1400) - 160;
        return (
          <div key={i} style={{ position: "absolute", left: x, top: c.y + Math.sin(drift / 3 + i) * 8, transform: `scale(${c.s})`, opacity: 0.9 }}>
            <div style={{ position: "relative", width: 260, height: 90 }}>
              <div style={{ position: "absolute", left: 0, top: 30, width: 260, height: 60, borderRadius: 40, background: "#FFFFFF" }} />
              <div style={{ position: "absolute", left: 50, top: 0, width: 110, height: 110, borderRadius: "50%", background: "#FFFFFF" }} />
              <div style={{ position: "absolute", left: 140, top: 14, width: 80, height: 80, borderRadius: "50%", background: "#FFFFFF" }} />
            </div>
          </div>
        );
      })}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        {LAYERS.map((l, i) => {
          const offset = (drift * l.speed * 60) % W;
          return <path key={i} d={hillPath(l, offset)} fill={l.color} opacity={l.opacity ?? 1} />;
        })}
      </svg>
      {/* 标题 */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 820,
          textAlign: "center",
          opacity: titleIn,
          transform: `translateY(${(1 - titleIn) * 60 - drift * 4}px)`,
        }}
      >
        <div style={{ fontSize: 30, letterSpacing: 14, color: BLUE_DEEP, fontWeight: 600, marginBottom: 18 }}>{sub}</div>
        <div style={{ fontSize: 92, fontWeight: 800, color: INK, letterSpacing: 6, textShadow: "0 8px 30px rgba(255,255,255,0.9)" }}>{title}</div>
      </div>
    </AbsoluteFill>
  );
};

export default ParallaxLayers;
