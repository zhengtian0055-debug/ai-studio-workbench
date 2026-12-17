import React from "react";
import { AbsoluteFill, random, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { BLUE, EASE, EASE_OUT, INK, SANS, p } from "./common";

const W = 1080;
const H = 1920;
const CX = 540;
const CY = 960;
const LINES = 56;

type Props = { text?: string; sub?: string; lines?: number };

/**
 * 速度线冲击：中心文字带运动模糊猛地放大砸入，周围放射状速度线向外流散，一圈冲击波扩散，画面轻微震动。
 */
export const ZoomPunch: React.FC<Props> = ({ text = "出发！", sub = "GO", lines = LINES }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const punch = spring({ frame, fps, config: { damping: 11, stiffness: 150, mass: 0.8 } });
  const prev = spring({ frame: frame - 1, fps, config: { damping: 11, stiffness: 150, mass: 0.8 } });
  const speed = Math.abs(punch - prev);
  const scale = 0.35 + 0.65 * punch;
  const blur = Math.min(18, speed * 90);
  const shakeAmt = (1 - p(frame, 4, 14, EASE_OUT)) * 14;
  const sx = (random(`sx-${frame}`) - 0.5) * shakeAmt;
  const sy = (random(`sy-${frame}`) - 0.5) * shakeAmt;
  const lineFade = 1 - p(frame, 14, 34, EASE_OUT);
  const ring = p(frame, 0, 26, EASE_OUT);
  const ringIn = p(frame, 0, 3, EASE_OUT);

  return (
    <AbsoluteFill style={{ fontFamily: SANS, justifyContent: "center", alignItems: "center", transform: `translate(${sx}px, ${sy}px)` }}>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        {Array.from({ length: lines }, (_, i) => {
          const a = random(`la-${i}`) * Math.PI * 2;
          const r0 = 380 + random(`lr-${i}`) * 260 + frame * 26;
          const len = (120 + random(`ll-${i}`) * 280) * (1 - ring * 0.4);
          const w = 1.5 + random(`lw-${i}`) * 3.5;
          const op = (0.25 + random(`lo-${i}`) * 0.6) * ringIn * lineFade;
          const x0 = CX + Math.cos(a) * r0;
          const y0 = CY + Math.sin(a) * r0;
          const x1 = CX + Math.cos(a) * (r0 + len);
          const y1 = CY + Math.sin(a) * (r0 + len);
          return <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} stroke={i % 5 === 0 ? BLUE : INK} strokeWidth={w} strokeLinecap="round" opacity={op} />;
        })}
        <circle cx={CX} cy={CY} r={120 + ring * 720} fill="none" stroke={BLUE} strokeWidth={10 * (1 - ring) + 1} opacity={(1 - ring) * 0.7 * ringIn} />
      </svg>
      <div
        style={{
          fontSize: 190,
          fontWeight: 900,
          color: INK,
          letterSpacing: 8,
          transform: `scale(${scale}) rotate(${(1 - punch) * -8}deg)`,
          filter: blur > 0.5 ? `blur(${blur}px)` : undefined,
          textShadow: "0 10px 40px rgba(57,120,246,0.25)",
        }}
      >
        {text}
      </div>
      <div
        style={{
          position: "absolute",
          top: 1130,
          fontSize: 34,
          letterSpacing: 16,
          fontWeight: 700,
          color: BLUE,
          opacity: p(frame, 10, 24, EASE_OUT),
        }}
      >
        {sub}
      </div>
    </AbsoluteFill>
  );
};

export default ZoomPunch;
