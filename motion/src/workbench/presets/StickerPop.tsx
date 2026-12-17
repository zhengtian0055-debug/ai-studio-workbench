import React from "react";
import { AbsoluteFill, random, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { AMBER, BLUE, CORAL, EASE, INK, MINT, SANS, p } from "./common";

type Sticker = { text: string; bg: string; fg: string; x: number; y: number; rot: number; size: number; pill: boolean };

type Props = { stickers?: Sticker[] };

const DEFAULTS: Sticker[] = [
  { text: "每日一骑", bg: BLUE, fg: "#FFFFFF", x: 300, y: 760, rot: -9, size: 44, pill: true },
  { text: "长治", bg: CORAL, fg: "#FFFFFF", x: 760, y: 880, rot: 7, size: 56, pill: false },
  { text: "100%", bg: MINT, fg: "#FFFFFF", x: 330, y: 1040, rot: 5, size: 40, pill: false },
  { text: "收藏", bg: AMBER, fg: INK, x: 740, y: 1120, rot: -6, size: 44, pill: true },
  { text: "骑行 VLOG", bg: INK, fg: "#FFFFFF", x: 540, y: 940, rot: 3, size: 50, pill: true },
];

/** 四角星形闪光 */
const Spark: React.FC<{ x: number; y: number; s: number; o: number; color: string }> = ({ x, y, s, o, color }) => (
  <svg width={60} height={60} viewBox="-30 -30 60 60" style={{ position: "absolute", left: x - 30, top: y - 30, transform: `scale(${s})`, opacity: o }}>
    <path d="M0 -26 C 2 -8, 8 -2, 26 0 C 8 2, 2 8, 0 26 C -2 8, -8 2, -26 0 C -8 -2, -2 -8, 0 -26 Z" fill={color} />
  </svg>
);

/**
 * 贴纸弹跳：五枚带白边、有投影的贴纸按顺序弹入，带过冲、旋转回弹，每次弹出伴随一颗小星光；落定后轻微摇摆。
 */
export const StickerPop: React.FC<Props> = ({ stickers = DEFAULTS }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill style={{ fontFamily: SANS }}>
      {stickers.map((s, i) => {
        const local = frame - (4 + i * 7);
        if (local < 0) return null;
        const sp = spring({ frame: local, fps, config: { damping: 8, stiffness: 170, mass: 0.8 } });
        const scale = Math.max(0, sp);
        const rot = s.rot + (1 - sp) * -40 + Math.sin(frame / 8 + i) * 1.5 * p(local, 10, 24, EASE);
        const spark = p(local, 0, 14, EASE);
        const sparkR = 60 + spark * 90;
        return (
          <div key={i}>
            <div
              style={{
                position: "absolute",
                left: s.x,
                top: s.y,
                transform: `translate(-50%, -50%) rotate(${rot}deg) scale(${scale})`,
                background: s.bg,
                color: s.fg,
                fontSize: s.size,
                fontWeight: 800,
                letterSpacing: 4,
                padding: s.pill ? "22px 40px" : "34px 30px",
                borderRadius: s.pill ? 999 : 28,
                border: "6px solid #FFFFFF",
                boxShadow: "0 14px 34px rgba(23,32,51,0.28), inset 0 -6px 0 rgba(0,0,0,0.12)",
                whiteSpace: "nowrap",
              }}
            >
              {s.text}
            </div>
            {spark > 0 && spark < 1 ? (
              <>
                <Spark x={s.x + sparkR * 0.7} y={s.y - sparkR * 0.7} s={1 - spark * 0.6} o={1 - spark} color="#FFFFFF" />
                <Spark x={s.x - sparkR * 0.6 + random(`sx-${i}`) * 20} y={s.y + sparkR * 0.6} s={0.6 - spark * 0.3} o={1 - spark} color={s.bg} />
              </>
            ) : null}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

export default StickerPop;
