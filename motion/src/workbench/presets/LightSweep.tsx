import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { BLUE, EASE, SANS, p } from "./common";

type Props = { text?: string; note?: string };

/**
 * 光泽标题条：深色玻璃质感的标题条从左向右展开，文字滑入，一道高光斜扫过条面，随后再来一道更淡的。
 */
export const LightSweep: React.FC<Props> = ({ text = "今天的路线有点特别", note = "今日骑行" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const open = p(frame, 0, 22, EASE);
  const textIn = spring({ frame: frame - 8, fps, config: { damping: 18, stiffness: 110 } });
  const sweep1 = p(frame, 18, 46, EASE);
  const sweep2 = p(frame, 50, 74, EASE);
  const glow = 0.5 + 0.5 * Math.sin(frame / 9);

  const band = (sweep: number, strength: number) =>
    sweep > 0 && sweep < 1 ? (
      <div
        key={strength}
        style={{
          position: "absolute",
          top: -80,
          bottom: -80,
          left: -320 + sweep * 1480,
          width: 240,
          background: `linear-gradient(100deg, rgba(255,255,255,0) 0%, rgba(255,255,255,${0.42 * strength}) 50%, rgba(255,255,255,0) 100%)`,
          transform: "skewX(-20deg)",
          pointerEvents: "none",
        }}
      />
    ) : null;

  return (
    <AbsoluteFill style={{ fontFamily: SANS, justifyContent: "center", alignItems: "center" }}>
      <div style={{ marginTop: 160, fontSize: 30, letterSpacing: 12, color: BLUE, fontWeight: 700, opacity: open, transform: `translateY(${(1 - open) * 16}px)` }}>
        {note}
      </div>
      <div
        style={{
          marginTop: 28,
          width: 840,
          height: 180,
          borderRadius: 30,
          overflow: "hidden",
          position: "relative",
          clipPath: `inset(0 ${(1 - open) * 100}% 0 0 round 30px)`,
          background: "linear-gradient(135deg, #172033 0%, #243047 60%, #1B2638 100%)",
          boxShadow: "0 30px 70px rgba(23,32,51,0.28)",
        }}
      >
        {/* 顶部玻璃高光 */}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.02) 45%, rgba(0,0,0,0.12) 100%)" }} />
        <div
          style={{
            position: "absolute",
            left: 54,
            top: 0,
            bottom: 0,
            display: "flex",
            alignItems: "center",
            gap: 26,
            opacity: Math.min(1, Math.max(0, textIn)),
            transform: `translateX(${(1 - textIn) * 60}px)`,
          }}
        >
          <div style={{ width: 16, height: 16, borderRadius: "50%", background: BLUE, boxShadow: `0 0 ${10 + glow * 14}px ${BLUE}` }} />
          <div style={{ fontSize: Math.min(66, Math.floor(690 / Math.max(1, Array.from(text).length))), fontWeight: 800, color: "#FFFFFF", letterSpacing: 4, whiteSpace: "nowrap" }}>{text}</div>
        </div>
        {band(sweep1, 1)}
        {band(sweep2, 0.45)}
      </div>
    </AbsoluteFill>
  );
};

export default LightSweep;
