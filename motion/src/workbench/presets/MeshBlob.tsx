import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BLUE, INK, SANS, p } from "./common";

const DURATION = 150;

type Props = { text?: string; sub?: string };

type Blob = { cx: number; cy: number; r: number; ax: number; ay: number; fx: number; fy: number; ph: number; color: string; op: number };

// 周期均为 DURATION 的整数分之一，保证首尾无缝循环
const BLOBS: Blob[] = [
  { cx: 260, cy: 560, r: 420, ax: 90, ay: 60, fx: 1, fy: 2, ph: 0, color: "#3978F6", op: 0.85 },
  { cx: 860, cy: 480, r: 360, ax: 70, ay: 80, fx: 2, fy: 1, ph: 1.3, color: "#8FB4FF", op: 0.8 },
  { cx: 560, cy: 1000, r: 460, ax: 100, ay: 70, fx: 1, fy: 2, ph: 2.1, color: "#B8A7FF", op: 0.7 },
  { cx: 220, cy: 1420, r: 380, ax: 80, ay: 60, fx: 2, fy: 1, ph: 0.7, color: "#1FC8A9", op: 0.55 },
  { cx: 880, cy: 1500, r: 420, ax: 90, ay: 70, fx: 1, fy: 2, ph: 3.4, color: "#FFB020", op: 0.55 },
];

/**
 * 流光渐变背景：五团柔焦色块沿李萨如轨迹缓慢漂移、形态微微起伏，叠加一层细微噪点，营造高级的渐变光感背景。可无缝循环。
 */
export const MeshBlob: React.FC<Props> = ({ text = "", sub = "" }) => {
  const frame = useCurrentFrame();
  const t = (frame / DURATION) * Math.PI * 2;
  const textIn = p(frame, 10, 34);

  return (
    <AbsoluteFill style={{ fontFamily: SANS, background: "#F4F7FF", overflow: "hidden" }}>
      {BLOBS.map((b, i) => {
        const x = b.cx + Math.sin(t * b.fx + b.ph) * b.ax;
        const y = b.cy + Math.cos(t * b.fy + b.ph) * b.ay;
        const morph = 1 + Math.sin(t * 3 + i) * 0.08;
        const br = `${50 + Math.sin(t * 2 + i) * 12}% ${50 - Math.sin(t * 2 + i) * 10}% ${58 + Math.cos(t * 2 + i) * 10}% ${42 - Math.cos(t * 2 + i) * 10}% / ${46 + Math.cos(t + i) * 10}% ${54 - Math.cos(t + i) * 8}% ${50 + Math.sin(t + i) * 10}% ${50 - Math.sin(t + i) * 10}%`;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x - b.r,
              top: y - b.r,
              width: b.r * 2 * morph,
              height: b.r * 2 * (2 - morph),
              borderRadius: br,
              background: `radial-gradient(circle at 40% 40%, ${b.color} 0%, ${b.color}cc 45%, ${b.color}00 72%)`,
              opacity: b.op,
              filter: "blur(60px)",
              transform: `rotate(${Math.sin(t + i) * 12}deg)`,
            }}
          />
        );
      })}
      {/* 噪点纹理 */}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: 0.07, mixBlendMode: "multiply" }}>
        <filter id="meshNoise">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#meshNoise)" />
      </svg>
      {text ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: 820, textAlign: "center", opacity: textIn, transform: `translateY(${(1 - textIn) * 30}px)` }}>
          <div style={{ fontSize: 84, fontWeight: 800, color: INK, letterSpacing: 6 }}>{text}</div>
          {sub ? <div style={{ marginTop: 16, fontSize: 32, letterSpacing: 10, color: "#3A4A66" }}>{sub}</div> : null}
        </div>
      ) : null}
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(255,255,255,0.35) 0%, rgba(255,255,255,0) 30%, rgba(255,255,255,0) 70%, rgba(255,255,255,0.35) 100%)" }} />
    </AbsoluteFill>
  );
};

export default MeshBlob;
