import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { BLUE, BLUE_DEEP, BLUE_SOFT, EASE, INK, SANS, p } from "./common";

const CARD_W = 780;
const CARD_H = 480;

type Props = { title?: string; sub?: string; tag?: string };

/**
 * 3D 卡片翻转：卡片从背面翻转 180° 到正面（弹簧缓动），落定后一道光带扫过卡面。
 */
export const CardFlip: React.FC<Props> = ({ title = "秋季骑行季", sub = "长治 · 漳泽湖环线", tag = "VOL.07" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - 8, fps, config: { damping: 15, stiffness: 80, mass: 1.1 } });
  const rotY = (1 - s) * 180;
  const enter = spring({ frame: frame - 2, fps, config: { damping: 20, stiffness: 120 } });
  const lift = (1 - enter) * 80;
  const sweep = p(frame, 34, 58, EASE);
  const shine = sweep > 0 && sweep < 1 ? 1 : 0;
  const shadow = 0.18 + 0.22 * Math.sin(Math.min(1, s) * Math.PI) * (1 - s * 0.3);

  const face: React.CSSProperties = {
    position: "absolute",
    inset: 0,
    width: CARD_W,
    height: CARD_H,
    borderRadius: 36,
    backfaceVisibility: "hidden",
    overflow: "hidden",
    boxShadow: `0 ${30 + lift * 0.5}px 70px rgba(23,32,51,${shadow})`,
  };

  return (
    <AbsoluteFill style={{ fontFamily: SANS, justifyContent: "center", alignItems: "center", perspective: 1800 }}>
      <div
        style={{
          width: CARD_W,
          height: CARD_H,
          position: "relative",
          transformStyle: "preserve-3d",
          transform: `translateY(${lift}px) rotateY(${rotY}deg) rotateX(${(1 - s) * 8}deg)`,
        }}
      >
        {/* 背面 */}
        <div style={{ ...face, transform: "rotateY(180deg)", background: "linear-gradient(160deg, #FFFFFF 0%, #EAF1FF 100%)", border: "1px solid rgba(57,120,246,0.25)" }}>
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ width: 120, height: 120, borderRadius: "50%", border: `10px solid ${BLUE}`, borderTopColor: "transparent", transform: `rotate(${frame * 3}deg)` }} />
          </div>
          <div style={{ position: "absolute", bottom: 40, left: 0, right: 0, textAlign: "center", fontSize: 26, letterSpacing: 10, color: BLUE, fontWeight: 600 }}>
            {tag}
          </div>
        </div>
        {/* 正面 */}
        <div style={{ ...face, background: `linear-gradient(135deg, ${BLUE_DEEP} 0%, ${BLUE} 55%, ${BLUE_SOFT} 130%)` }}>
          <div style={{ position: "absolute", top: -120, right: -120, width: 360, height: 360, borderRadius: "50%", background: "rgba(255,255,255,0.14)" }} />
          <div style={{ position: "absolute", bottom: -160, left: -80, width: 420, height: 420, borderRadius: "50%", background: "rgba(255,255,255,0.08)" }} />
          <div style={{ position: "absolute", left: 64, top: 72, fontSize: 24, letterSpacing: 8, color: "rgba(255,255,255,0.8)", fontWeight: 600, opacity: s }}>
            {tag}
          </div>
          <div style={{ position: "absolute", left: 64, top: 150, fontSize: 84, fontWeight: 800, color: "#FFFFFF", letterSpacing: 4, opacity: Math.min(1, Math.max(0, (s - 0.6) / 0.3)), transform: `translateY(${(1 - s) * 20}px)` }}>
            {title}
          </div>
          <div style={{ position: "absolute", left: 66, top: 272, width: 120 * s, height: 6, borderRadius: 3, background: "rgba(255,255,255,0.7)" }} />
          <div style={{ position: "absolute", left: 64, bottom: 70, fontSize: 34, letterSpacing: 3, color: "rgba(255,255,255,0.9)", opacity: Math.min(1, Math.max(0, (s - 0.7) / 0.3)) }}>
            {sub}
          </div>
          {/* 光带 */}
          <div
            style={{
              position: "absolute",
              top: -100,
              bottom: -100,
              left: -300 + sweep * (CARD_W + 600),
              width: 220,
              background: "linear-gradient(100deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.45) 50%, rgba(255,255,255,0) 100%)",
              transform: "skewX(-18deg)",
              opacity: shine,
              pointerEvents: "none",
            }}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};

export default CardFlip;
