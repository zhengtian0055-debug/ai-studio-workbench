import React from "react";
import { AbsoluteFill, random, useCurrentFrame } from "remotion";
import { BLUE, EASE, INK, SANS, p } from "./common";

const SLICES = 12;
const BOX_H = 170; // 文字块高度

type Props = { text?: string; sub?: string };

/**
 * 故障切片：标题以 RGB 分离 + 横向切片错位的方式出现，30 帧后收束为干净的字，再扫出一条蓝色下划线。
 */
export const GlitchSlice: React.FC<Props> = ({ text = "信号已连接", sub = "SIGNAL RESTORED" }) => {
  const frame = useCurrentFrame();
  const resolve = p(frame, 30, 50, EASE); // 0 = 全故障，1 = 干净
  const q = Math.floor(frame / 2);
  const burst = random(`burst-${q}`) > 0.45 ? 1 : 0.25; // 故障强度按块波动
  const amt = (1 - resolve) * 90 * burst;
  const split = (1 - resolve) * 26 * (0.6 + 0.4 * random(`split-${q}`));
  const scanY = ((frame * 47) % 1920);
  const underline = p(frame, 46, 66, EASE);
  const cleanIn = p(frame, 34, 50, EASE);

  const base: React.CSSProperties = {
    position: "absolute",
    left: 0,
    right: 0,
    top: 860,
    height: BOX_H,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 118,
    fontWeight: 800,
    letterSpacing: 8,
    whiteSpace: "nowrap",
  };

  return (
    <AbsoluteFill style={{ fontFamily: SANS, justifyContent: "center", alignItems: "center" }}>
      {/* RGB 分离层（收束时淡出） */}
      <div style={{ position: "absolute", inset: 0, opacity: Math.min(1, frame / 3) * (1 - resolve) }}>
        {Array.from({ length: SLICES }, (_, i) => {
          const top = (BOX_H / SLICES) * i;
          const dx = (random(`s${i}-${q}`) - 0.5) * amt;
          const clip: React.CSSProperties = {
            clipPath: `inset(${top}px 0 ${BOX_H - top - BOX_H / SLICES}px 0)`,
          };
          return (
            <div key={i}>
              <div style={{ ...base, ...clip, color: "#FF2D55", transform: `translate(${dx + split}px, 0)`, mixBlendMode: "screen" }}>{text}</div>
              <div style={{ ...base, ...clip, color: "#22D3EE", transform: `translate(${dx - split}px, 0)`, mixBlendMode: "screen" }}>{text}</div>
            </div>
          );
        })}
      </div>
      {/* 干净的最终文字 */}
      <div style={{ ...base, color: INK, opacity: cleanIn, transform: `translateY(${(1 - cleanIn) * 10}px)` }}>
        {text}
      </div>

      {/* 下划线 + 小字 */}
      <div style={{ position: "absolute", top: 1062, width: 560, height: 6, borderRadius: 3, background: BLUE, transformOrigin: "50% 50%", transform: `scaleX(${underline})` }} />
      <div
        style={{
          position: "absolute",
          top: 1104,
          fontSize: 30,
          letterSpacing: 12,
          color: "#6B7A93",
          fontFamily: '"Consolas", "Microsoft YaHei", monospace',
          opacity: underline,
        }}
      >
        {sub}
      </div>

      {/* 扫描线 */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: scanY,
          height: 3,
          background: "rgba(23,32,51,0.18)",
          opacity: (1 - resolve) * 0.9,
        }}
      />
    </AbsoluteFill>
  );
};

export default GlitchSlice;
