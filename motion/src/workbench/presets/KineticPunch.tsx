import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { BLUE, EASE, INK, SANS, p } from "./common";

type Props = {
  text?: string;
  sub?: string;
  /** 用品牌蓝高亮的字（在 text 中的下标） */
  accentIndex?: number;
};

/**
 * 逐字冲击：文字一个一个砸进画面，落点带挤压/拉伸与拖影模糊，最后蓝色横线扫出。
 */
export const KineticPunch: React.FC<Props> = ({ text = "别再等灵感了", sub = "现在就出发", accentIndex = 4 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const chars = Array.from(text);
  const step = 5;
  const firstDelay = 6;

  const subIn = spring({ frame: frame - (firstDelay + chars.length * step + 8), fps, config: { damping: 18, stiffness: 120 } });
  const bar = p(frame, firstDelay + chars.length * step + 2, firstDelay + chars.length * step + 22, EASE);

  return (
    <AbsoluteFill style={{ fontFamily: SANS, justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 6, marginTop: -120 }}>
        {chars.map((ch, i) => {
          const local = frame - (firstDelay + i * step);
          if (local < 0) return <span key={i} style={{ fontSize: 150, width: 150, visibility: "hidden" }}>{ch}</span>;
          const s = spring({ frame: local, fps, config: { damping: 12, stiffness: 190, mass: 0.9 } });
          const prev = spring({ frame: local - 1, fps, config: { damping: 12, stiffness: 190, mass: 0.9 } });
          const y = (1 - s) * -260;
          const speed = Math.abs(s - prev);
          const over = Math.max(0, s - 1); // 超过 1 的部分 = 落点过冲 → 挤压
          const squashY = 1 - over * 1.1 - speed * 0.25;
          const squashX = 1 + over * 0.9 + speed * 0.2;
          const color = i === accentIndex ? BLUE : INK;
          const settled = p(frame, firstDelay + i * step + 18, firstDelay + i * step + 34);
          const idle = settled * Math.sin(frame / 16 + i * 0.9) * 3;
          const blur = Math.min(14, speed * 260);
          const trail = Math.min(1, speed * 10); // 拖影只在高速运动时可见，落定后消失
          const ghost = (offset: number, opacity: number) =>
            opacity * trail > 0.02 && local - offset > 0 ? (
              <span
                key={`g${offset}`}
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  fontSize: 150,
                  fontWeight: 800,
                  color,
                  opacity: opacity * trail,
                  transform: `translateY(${(1 - spring({ frame: local - offset, fps, config: { damping: 12, stiffness: 190, mass: 0.9 } })) * -260}px)`,
                  filter: `blur(${blur + 4}px)`,
                }}
              >
                {ch}
              </span>
            ) : null;
          return (
            <span key={i} style={{ position: "relative", display: "inline-block", width: 150, height: 190, opacity: Math.min(1, local / 2) }}>
              {ghost(4, 0.14)}
              {ghost(2, 0.26)}
              <span
                style={{
                  position: "relative",
                  display: "inline-block",
                  fontSize: 150,
                  lineHeight: "190px",
                  fontWeight: 800,
                  color,
                  transformOrigin: "50% 92%",
                  transform: `translateY(${y + idle}px) scale(${squashX} ${squashY})`,
                  filter: blur > 0.4 ? `blur(${blur}px)` : undefined,
                }}
              >
                {ch}
              </span>
            </span>
          );
        })}
      </div>

      <div style={{ marginTop: 36, height: 8, width: 520, position: "relative", overflow: "hidden", borderRadius: 4 }}>
        <div style={{ position: "absolute", inset: 0, background: BLUE, transformOrigin: "0 50%", transform: `scaleX(${bar})` }} />
      </div>

      <div
        style={{
          marginTop: 34,
          fontSize: 46,
          letterSpacing: 14,
          color: "#5B6B85",
          opacity: interpolate(subIn, [0, 1], [0, 1]),
          transform: `translateY(${(1 - subIn) * 40}px)`,
        }}
      >
        {sub}
      </div>
    </AbsoluteFill>
  );
};

export default KineticPunch;
