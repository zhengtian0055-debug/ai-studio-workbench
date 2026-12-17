import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { BLUE, EASE, EASE_IN, INK, SANS, p } from "./common";

const W = 1080;
const H = 1920;
const OPEN_X = 150; // 中心开窗左右留边
const OPEN_Y = 640; // 中心开窗上下留边

type Props = { text?: string; sub?: string; exit?: boolean };

/**
 * 四向分屏：四块半透明白板从上下左右滑入，围出一个中心画框，标题弹入画面中央；
 * exit=true 时结尾四板再滑出，可作转场使用。透明底，叠在素材上即分屏取景框。
 */
export const SplitReveal: React.FC<Props> = ({ text = "换个角度看长治", sub = "SPLIT SCREEN", exit = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ins = [p(frame, 0, 24, EASE), p(frame, 4, 28, EASE), p(frame, 8, 32, EASE), p(frame, 12, 36, EASE)];
  const outs = exit ? [p(frame, 62, 84, EASE_IN), p(frame, 66, 88, EASE_IN), p(frame, 70, 92, EASE_IN), p(frame, 74, 96, EASE_IN)] : [0, 0, 0, 0];
  const k = (i: number) => ins[i] * (1 - outs[i]);
  const textIn = spring({ frame: frame - 26, fps, config: { damping: 13, stiffness: 130 } });
  const textOut = exit ? 1 - p(frame, 60, 70, EASE_IN) : 1;

  const panel: React.CSSProperties = {
    position: "absolute",
    background: "rgba(255,255,255,0.92)",
  };
  const edge = (color: string) => ({ position: "absolute" as const, background: color });

  return (
    <AbsoluteFill style={{ fontFamily: SANS }}>
      {/* 上 */}
      <div style={{ ...panel, left: 0, right: 0, top: -OPEN_Y + k(0) * OPEN_Y, height: OPEN_Y }}>
        <div style={{ ...edge(BLUE), left: 0, right: 0, bottom: 0, height: 8 }} />
      </div>
      {/* 下 */}
      <div style={{ ...panel, left: 0, right: 0, bottom: -OPEN_Y + k(1) * OPEN_Y, height: OPEN_Y }}>
        <div style={{ ...edge(BLUE), left: 0, right: 0, top: 0, height: 8 }} />
      </div>
      {/* 左 */}
      <div style={{ ...panel, left: -OPEN_X + k(2) * OPEN_X, top: OPEN_Y, bottom: OPEN_Y, width: OPEN_X }}>
        <div style={{ ...edge(BLUE), top: 0, bottom: 0, right: 0, width: 8 }} />
      </div>
      {/* 右 */}
      <div style={{ ...panel, right: -OPEN_X + k(3) * OPEN_X, top: OPEN_Y, bottom: OPEN_Y, width: OPEN_X }}>
        <div style={{ ...edge(BLUE), top: 0, bottom: 0, left: 0, width: 8 }} />
      </div>

      <div
        style={{
          position: "absolute",
          left: OPEN_X + 40,
          right: OPEN_X + 40,
          top: 0,
          bottom: 0,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          textAlign: "center",
          opacity: Math.min(1, Math.max(0, textIn)) * textOut,
          transform: `scale(${0.7 + 0.3 * textIn})`,
        }}
      >
        <div style={{ fontSize: 28, letterSpacing: 12, color: BLUE, fontWeight: 700, marginBottom: 22, opacity: textIn }}>{sub}</div>
        <div style={{ fontSize: 76, lineHeight: 1.25, fontWeight: 800, color: INK, letterSpacing: 4, textShadow: "0 4px 24px rgba(255,255,255,0.9)" }}>{text}</div>
      </div>
    </AbsoluteFill>
  );
};

export default SplitReveal;
