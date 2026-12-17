import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { AMBER, BLUE, EASE, INK, MINT, SANS, p } from "./common";

const CARD_W = 780;
const CARD_H = 380;
const CY = 960;

type Props = { title?: string; stats?: { label: string; value: string }[] };

const CARDS = [
  { dy: -190, scale: 0.86, rot: -5, lines: [0.62, 0.4] },
  { dy: -120, scale: 0.92, rot: -2, lines: [0.7, 0.5, 0.3] },
  { dy: -50, scale: 0.97, rot: 1.5, lines: [0.55, 0.35] },
];

/**
 * 玻璃卡片层叠：在柔和的彩色光斑背景上，几张磨砂玻璃卡片从下方依次升入并扇形叠放，最前一张显示标题与数据。
 */
export const GlassStack: React.FC<Props> = ({ title = "本周骑行报告", stats = [
  { label: "里程", value: "128 km" },
  { label: "爬升", value: "640 m" },
  { label: "时长", value: "5.2 h" },
] }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / 30;
  const breathe = Math.sin(t * 1.6) * 6;

  const blobs = [
    { x: 160 + Math.sin(t * 0.9) * 60, y: 620 + Math.cos(t * 0.7) * 50, s: 520, c: BLUE, o: 0.8 },
    { x: 900 + Math.cos(t * 0.8) * 50, y: 1250 + Math.sin(t * 1.1) * 60, s: 560, c: MINT, o: 0.6 },
    { x: 300 + Math.sin(t * 0.6 + 2) * 70, y: 1400 + Math.cos(t * 0.5) * 40, s: 420, c: AMBER, o: 0.6 },
    { x: 820 + Math.cos(t * 0.7 + 1) * 60, y: 560, s: 380, c: "#B8A7FF", o: 0.65 },
  ];

  const cardStyle = (i: number): React.CSSProperties => ({
    position: "absolute",
    left: (1080 - CARD_W) / 2,
    top: CY - CARD_H / 2,
    width: CARD_W,
    height: CARD_H,
    borderRadius: 36,
    background: "rgba(255,255,255,0.58)",
    backdropFilter: "blur(28px) saturate(150%)",
    WebkitBackdropFilter: "blur(28px) saturate(150%)",
    border: "1.5px solid rgba(255,255,255,0.95)",
    boxShadow: "0 30px 60px rgba(23,32,51,0.14), inset 0 1px 0 rgba(255,255,255,0.9)",
  });

  return (
    <AbsoluteFill style={{ fontFamily: SANS, background: "linear-gradient(180deg, #EEF4FF 0%, #F8FBFF 100%)", overflow: "hidden" }}>
      {blobs.map((b, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: b.x - b.s / 2,
            top: b.y - b.s / 2,
            width: b.s,
            height: b.s,
            borderRadius: "50%",
            background: `radial-gradient(circle, ${b.c} 0%, rgba(255,255,255,0) 70%)`,
            opacity: b.o,
            filter: "blur(40px)",
          }}
        />
      ))}

      {CARDS.map((c, i) => {
        const sp = spring({ frame: frame - (6 + i * 7), fps, config: { damping: 14, stiffness: 90, mass: 1 } });
        if (frame < 6 + i * 7) return null;
        const y = (1 - sp) * 900;
        return (
          <div
            key={i}
            style={{
              ...cardStyle(i),
              transform: `translateY(${c.dy + y + breathe * (i - 1) * 0.3}px) rotate(${c.rot}deg) scale(${c.scale})`,
              opacity: Math.min(1, sp * 1.5),
            }}
          >
            <div style={{ padding: "40px 48px", display: "flex", flexDirection: "column", gap: 22 }}>
              {c.lines.map((w, j) => (
                <div key={j} style={{ height: j === 0 ? 34 : 18, width: `${w * 100}%`, borderRadius: 8, background: "rgba(23,32,51,0.14)" }} />
              ))}
            </div>
          </div>
        );
      })}

      {/* 前景卡片 */}
      <div
        style={{
          ...cardStyle(3),
          transform: `translateY(${(1 - spring({ frame: frame - 27, fps, config: { damping: 14, stiffness: 90, mass: 1 } })) * 900 + breathe * 0.4}px)`,
          opacity: Math.min(1, spring({ frame: frame - 27, fps, config: { damping: 14, stiffness: 90, mass: 1 } }) * 1.5),
          background: "rgba(255,255,255,0.72)",
        }}
      >
        <div style={{ padding: "44px 52px", display: "flex", flexDirection: "column", gap: 26 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 14, height: 14, borderRadius: 4, background: BLUE, transform: "rotate(45deg)" }} />
            <div style={{ fontSize: 26, letterSpacing: 8, color: "#5B6B85" }}>周报</div>
          </div>
          <div style={{ fontSize: 64, fontWeight: 800, color: INK, letterSpacing: 4, opacity: p(frame, 34, 48, EASE) }}>{title}</div>
          <div style={{ display: "flex", gap: 16, marginTop: 6 }}>
            {stats.map((s, i) => (
              <div
                key={i}
                style={{
                  flex: 1,
                  padding: "18px 20px",
                  borderRadius: 20,
                  background: "rgba(57,120,246,0.08)",
                  border: "1px solid rgba(57,120,246,0.18)",
                  opacity: p(frame, 40 + i * 4, 54 + i * 4, EASE),
                  transform: `translateY(${(1 - p(frame, 40 + i * 4, 54 + i * 4, EASE)) * 20}px)`,
                }}
              >
                <div style={{ fontSize: 22, color: "#5B6B85", letterSpacing: 4, marginBottom: 6 }}>{s.label}</div>
                <div style={{ fontSize: 36, fontWeight: 800, color: BLUE, fontVariantNumeric: "tabular-nums" }}>{s.value}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export default GlassStack;
