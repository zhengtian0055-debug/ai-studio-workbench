import React from "react";
import { AbsoluteFill, random, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { BLUE, BLUE_SOFT, EASE_IO, INK, SANS, p } from "./common";

const W = 1080;
const H = 1920;
const CX = 540;
const CY = 960;
const N = 96;
const R = 300;

type Props = { text?: string; sub?: string; particles?: number };

type Particle = { a0: number; rank: number; rJit: number; size: number; color: string; tw: number };

const build = (n: number): Particle[] => {
  const a0 = Array.from({ length: n }, (_, i) => random(`pa-${i}`) * Math.PI * 2);
  const order = a0.map((a, i) => [a, i] as const).sort((x, y) => x[0] - y[0]);
  const rank = new Array(n).fill(0);
  order.forEach(([, i], r) => (rank[i] = r));
  return Array.from({ length: n }, (_, i) => ({
    a0: a0[i],
    rank: rank[i],
    rJit: 0.75 + random(`pr-${i}`) * 0.5,
    size: 4 + random(`ps-${i}`) * 7,
    color: [BLUE, BLUE_SOFT, "#FFFFFF", "#1F4FD8"][Math.floor(random(`pc-${i}`) * 4)],
    tw: random(`pt-${i}`) * Math.PI * 2,
  }));
};

/**
 * 粒子成环：粒子从中心炸开，带着过冲飞散，再缓缓收拢成一枚旋转的光环，中心文字弹入。
 */
export const ParticleRing: React.FC<Props> = ({ text = "专注", sub = "每周一个目标", particles = N }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const list = build(particles);
  const burst = spring({ frame, fps, config: { damping: 9, stiffness: 60, mass: 1 } }); // 带过冲
  const settle = p(frame, 26, 56, EASE_IO);
  const spin = frame * 0.35; // 收拢后缓慢旋转
  const textIn = spring({ frame: frame - 40, fps, config: { damping: 14, stiffness: 140 } });
  const glow = p(frame, 10, 40, EASE_IO);

  return (
    <AbsoluteFill style={{ fontFamily: SANS, justifyContent: "center", alignItems: "center" }}>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <radialGradient id="ringGlow" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0.55" stopColor={BLUE} stopOpacity="0" />
            <stop offset="0.78" stopColor={BLUE} stopOpacity="0.16" />
            <stop offset="1" stopColor={BLUE} stopOpacity="0" />
          </radialGradient>
          <filter id="pGlow" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="3" />
          </filter>
        </defs>
        <circle cx={CX} cy={CY} r={R * 1.6} fill="url(#ringGlow)" opacity={glow} />
        {list.map((pt, i) => {
          const rBurst = burst * R * pt.rJit * 1.25;
          const r = rBurst * (1 - settle) + R * settle;
          const a = pt.a0 * (1 - settle) + (pt.rank / list.length) * Math.PI * 2 * settle + spin * settle;
          const x = CX + Math.cos(a) * r;
          const y = CY + Math.sin(a) * r;
          const twinkle = settle * (0.65 + 0.35 * Math.sin(frame / 5 + pt.tw));
          const size = pt.size * (1.6 - 0.6 * settle);
          const op = Math.min(1, frame / 3) * (0.55 + 0.45 * twinkle);
          return (
            <g key={i}>
              <circle cx={x} cy={y} r={size * 1.6} fill={pt.color} opacity={op * 0.35} filter="url(#pGlow)" />
              <circle cx={x} cy={y} r={size * 0.5} fill={pt.color} opacity={op} />
            </g>
          );
        })}
      </svg>
      <div style={{ textAlign: "center", opacity: Math.min(1, Math.max(0, textIn)), transform: `scale(${0.6 + 0.4 * textIn})` }}>
        <div style={{ fontSize: 120, fontWeight: 800, color: INK, letterSpacing: 10 }}>{text}</div>
        <div style={{ marginTop: 10, fontSize: 32, letterSpacing: 8, color: "#6B7A93" }}>{sub}</div>
      </div>
    </AbsoluteFill>
  );
};

export default ParticleRing;
