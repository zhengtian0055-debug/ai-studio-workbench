import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { BLUE, BLUE_SOFT, INK, MONO, SANS, p } from "./common";

const CX = 540;
const CY = 960;
const R = 300;
const SEG = 24; // 每个数字的帧数
const SEGMENTS = 4; // 3, 2, 1, 开始

type Props = { label?: string; startFrom?: number };

/**
 * 片头倒计时：深色底、细十字线、外圈刻度，蓝色扇形wipe每秒转一圈，数字 3-2-1 缩放淡入淡出，最后闪出"开始"。
 */
export const Countdown: React.FC<Props> = ({ label = "长治 · 骑行日志", startFrom = 3 }) => {
  const frame = useCurrentFrame();
  const seg = Math.min(SEGMENTS - 1, Math.floor(frame / SEG));
  const local = frame - seg * SEG;
  const isGo = seg === SEGMENTS - 1;
  const num = startFrom - seg;
  const wipe = Easing.inOut(Easing.cubic)(Math.min(1, local / SEG));
  const numIn = p(local, 0, 6);
  const numOut = 1 - p(local, SEG - 5, SEG, Easing.in(Easing.quad));
  const numOp = isGo ? 0 : numIn * numOut;
  const numScale = isGo ? 1 : interpolate(numIn * numOut, [0, 1], [1.25, 1]);
  const goScale = isGo ? interpolate(p(local, 0, 8, Easing.out(Easing.back(1.6))), [0, 1], [0.6, 1]) : 0;
  const goOp = isGo ? p(local, 0, 4) * (1 - p(local, SEG - 3, SEG)) : 0;
  const flash = isGo ? p(local, 0, 3) * (1 - p(local, 6, 14)) : 0;
  const goR = isGo ? interpolate(p(local, 0, 10), [0, 1], [R, 1500]) : 0;
  const ringIn = p(frame, 0, 10);

  const ticks = Array.from({ length: 60 }, (_, i) => {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const long = i % 5 === 0;
    const r0 = R + 24;
    const r1 = R + (long ? 56 : 40);
    const lit = (i / 60) <= wipe && !isGo;
    return { x0: CX + Math.cos(a) * r0, y0: CY + Math.sin(a) * r0, x1: CX + Math.cos(a) * r1, y1: CY + Math.sin(a) * r1, long, lit };
  });

  return (
    <AbsoluteFill style={{ fontFamily: SANS, background: "radial-gradient(circle at 50% 50%, #1A2540 0%, #0F1626 60%, #0A0F1C 100%)" }}>
      {/* 十字线 */}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: ringIn }}>
        <line x1={0} y1={CY} x2={1080} y2={CY} stroke="rgba(255,255,255,0.08)" strokeWidth={1.5} />
        <line x1={CX} y1={0} x2={CX} y2={1920} stroke="rgba(255,255,255,0.08)" strokeWidth={1.5} />
        <circle cx={CX} cy={CY} r={R} fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth={2} />
        {ticks.map((t, i) => (
          <line key={i} x1={t.x0} y1={t.y0} x2={t.x1} y2={t.y1} stroke={t.lit ? BLUE_SOFT : "rgba(255,255,255,0.22)"} strokeWidth={t.long ? 3 : 1.5} strokeLinecap="round" />
        ))}
        {/* 旋转 wipe */}
        {!isGo ? (
          <circle cx={CX} cy={CY} r={R} fill="none" stroke={BLUE} strokeWidth={14} strokeLinecap="round" pathLength={1} strokeDasharray={`${wipe} 1`} transform={`rotate(-90 ${CX} ${CY})`} />
        ) : null}
        {isGo ? <circle cx={CX} cy={CY} r={goR} fill={BLUE} opacity={0.9 * (1 - p(local, 10, SEG))} /> : null}
      </svg>

      {/* 数字 */}
      {!isGo ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: CY - 150,
            textAlign: "center",
            fontSize: 300,
            lineHeight: "300px",
            fontWeight: 800,
            color: "#FFFFFF",
            fontVariantNumeric: "tabular-nums",
            opacity: numOp,
            transform: `scale(${numScale})`,
          }}
        >
          {num}
        </div>
      ) : (
        <div style={{ position: "absolute", left: 0, right: 0, top: CY - 90, textAlign: "center", fontSize: 150, lineHeight: "180px", fontWeight: 900, color: "#FFFFFF", letterSpacing: 20, opacity: goOp, transform: `scale(${goScale})` }}>
          开始
        </div>
      )}

      {/* 顶部标签与底部帧计数 */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 560, textAlign: "center", fontSize: 30, letterSpacing: 12, color: "rgba(255,255,255,0.6)", opacity: ringIn }}>
        {label}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1340, textAlign: "center", fontFamily: MONO, fontSize: 28, letterSpacing: 8, color: BLUE_SOFT, opacity: ringIn }}>
        {`FRAME ${String(frame + 1).padStart(6, "0")}`}
      </div>
      <div style={{ position: "absolute", left: 90, top: 90, display: "flex", alignItems: "center", gap: 14, opacity: ringIn }}>
        <div style={{ width: 16, height: 16, borderRadius: "50%", background: "#FF4D4F", opacity: Math.sin(frame / 4) > 0 ? 1 : 0.25 }} />
        <div style={{ fontFamily: MONO, fontSize: 26, letterSpacing: 6, color: "rgba(255,255,255,0.75)" }}>REC</div>
      </div>
      <div style={{ position: "absolute", right: 90, top: 90, fontFamily: MONO, fontSize: 26, letterSpacing: 6, color: "rgba(255,255,255,0.45)" }}>1080 × 1920 · 30 FPS</div>
      <AbsoluteFill style={{ background: "#FFFFFF", opacity: flash * 0.6, pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};

export default Countdown;
