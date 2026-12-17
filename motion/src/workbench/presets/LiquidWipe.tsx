import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BLUE, BLUE_DEEP, BLUE_SOFT, EASE, EASE_IO, p } from "./common";

const W = 1080;
const H = 1920;
const DURATION = 60;

type Props = { color?: string; softness?: number };

/** 画一条竖向的波浪边：返回 y 从 0→H 的 x 坐标数组 */
const edge = (baseX: number, t: number, seed: number) => {
  const pts: [number, number][] = [];
  for (let y = -40; y <= H + 40; y += 60) {
    const x =
      baseX +
      Math.sin(y / 190 + t * 5 + seed) * 64 +
      Math.sin(y / 83 - t * 7 + seed * 2.3) * 30;
    pts.push([x, y]);
  }
  return pts;
};

/**
 * 液态转场：蓝色液面从左侧涌入盖满画面，再向右流出。边缘带柔化与高光，透明底，可直接叠在两段素材之间。
 */
export const LiquidWipe: React.FC<Props> = ({ color = BLUE, softness = 12 }) => {
  const frame = useCurrentFrame();
  const cover = p(frame, 0, 30, EASE_IO);
  const reveal = p(frame, 28, 60, EASE_IO);
  const leadX = -260 + cover * 1600;
  const tailX = -260 + reveal * 1600;
  const t = frame / 30;

  const lead = edge(leadX, t, 1.7);
  const tail = edge(tailX, t, 4.1);
  const band =
    tail.map(([x, y]) => `L ${x.toFixed(1)} ${y.toFixed(1)}`).join(" ") +
    lead
      .slice()
      .reverse()
      .map(([x, y]) => `L ${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const headPath = lead.map(([x, y], i) => `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");

  return (
    <AbsoluteFill>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <linearGradient id="lq" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor={BLUE_DEEP} />
            <stop offset="0.5" stopColor={color} />
            <stop offset="1" stopColor={BLUE_SOFT} />
          </linearGradient>
          <filter id="lqSoft" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation={softness} />
          </filter>
          <filter id="lqSoft2" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation={4} />
          </filter>
        </defs>
        {/* 柔边：先画一层放大模糊的浅色，再画主体 */}
        <path d={`M ${tail[0][0]} 0 ${band} Z`} fill={color} opacity={0.45} filter="url(#lqSoft)" />
        <path d={`M ${tail[0][0]} 0 ${band} Z`} fill="url(#lq)" />
        {/* 前缘高光 */}
        <path d={headPath} fill="none" stroke="#FFFFFF" strokeWidth={10} strokeLinecap="round" opacity={0.55 * (1 - reveal)} filter="url(#lqSoft2)" />
        <path d={headPath} fill="none" stroke="#FFFFFF" strokeWidth={2.5} strokeLinecap="round" opacity={0.8 * (1 - reveal)} />
      </svg>
    </AbsoluteFill>
  );
};

export default LiquidWipe;
