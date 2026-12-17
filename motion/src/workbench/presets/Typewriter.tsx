import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { BLUE, EASE_IO, INK, SANS, p } from "./common";

const FS = 46;
const LINE_H = 78;
const VISIBLE = 4; // 纸面上可见的行数
const CHAR_FRAMES = 2; // 每个字几帧

type Props = { lines?: string[]; title?: string };

const DEFAULT_LINES = ["清晨五点半，", "漳泽湖边起雾了，", "车胎碾过露水，", "风比昨天更凉一些，", "城市还没醒，", "我已经在路上。"];

/**
 * 打字机：一张带横线的纸卡从下方升入，文字逐字敲出，光标闪烁；写满一屏后纸面向上"进纸"，继续打下一行。
 */
export const Typewriter: React.FC<Props> = ({ lines = DEFAULT_LINES, title = "骑行日记 · 12 / 17" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const paperIn = spring({ frame, fps, config: { damping: 18, stiffness: 90 } });

  // 每行的起始帧
  const starts: number[] = [];
  let cursor = 14;
  for (const l of lines) {
    starts.push(cursor);
    cursor += Array.from(l).length * CHAR_FRAMES + 8;
  }
  const totalChars = lines.reduce((a, l) => a + Array.from(l).length, 0);

  let currentLine = 0;
  for (let i = 0; i < lines.length; i++) if (frame >= starts[i]) currentLine = i;
  const typed = lines.map((l, i) => {
    const n = Math.floor((frame - starts[i]) / CHAR_FRAMES);
    return Math.max(0, Math.min(Array.from(l).length, n));
  });
  const typingNow = typed[currentLine] < Array.from(lines[currentLine]).length && frame >= starts[currentLine];
  const caretOn = typingNow ? frame % 6 < 4 : Math.floor(frame / 15) % 2 === 0;

  // 纸面进纸：可见窗口从第 max(0, currentLine - VISIBLE + 1) 行开始，在新行开始前完成进纸
  const topLine = Math.max(0, currentLine - VISIBLE + 1);
  const trigger = topLine === 0 ? 12 : starts[topLine + VISIBLE - 1];
  const feed = p(frame, trigger - 4, trigger + 6, EASE_IO);
  const scrollY = -(topLine - 1 + feed) * LINE_H;

  return (
    <AbsoluteFill style={{ fontFamily: SANS, justifyContent: "center", alignItems: "center" }}>
      <div
        style={{
          width: 880,
          marginTop: 240,
          background: "#FFFFFF",
          borderRadius: 18,
          boxShadow: "0 30px 80px rgba(23,32,51,0.18), 0 2px 0 rgba(23,32,51,0.04)",
          padding: "44px 56px 56px",
          transform: `translateY(${(1 - paperIn) * 300}px)`,
          opacity: Math.min(1, paperIn * 2),
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 22, opacity: p(frame, 6, 20, EASE_IO) }}>
          <div style={{ width: 10, height: 10, borderRadius: "50%", background: BLUE }} />
          <div style={{ fontSize: 26, letterSpacing: 6, color: "#5B6B85" }}>{title}</div>
          <div style={{ flex: 1, height: 1, background: "rgba(23,32,51,0.12)" }} />
          <div style={{ fontSize: 24, color: "#9AA6BA", fontVariantNumeric: "tabular-nums" }}>{String(Math.min(totalChars, typed.reduce((a, b) => a + b, 0))).padStart(2, "0")} 字</div>
        </div>

        <div style={{ position: "relative", height: LINE_H * VISIBLE, overflow: "hidden" }}>
          {/* 横线 */}
          {Array.from({ length: VISIBLE }, (_, i) => (
            <div key={i} style={{ position: "absolute", left: 0, right: 0, top: LINE_H * (i + 1) - 12, height: 1, background: "rgba(57,120,246,0.22)" }} />
          ))}
          <div style={{ position: "absolute", left: 0, top: 0, transform: `translateY(${scrollY}px)` }}>
            {lines.map((l, i) => {
              const chars = Array.from(l);
              const n = typed[i];
              const isCurrent = i === currentLine;
              return (
                <div key={i} style={{ height: LINE_H, display: "flex", alignItems: "center", fontSize: FS, color: INK, whiteSpace: "pre" }}>
                  <span>{chars.slice(0, n).join("")}</span>
                  {isCurrent && caretOn ? <span style={{ display: "inline-block", width: 5, height: 52, background: BLUE, marginLeft: 4, marginTop: 6 }} /> : null}
                  {isCurrent && typingNow ? <span style={{ display: "inline-block", width: 22, height: 4, background: "rgba(57,120,246,0.6)", marginLeft: 2, borderRadius: 2, marginTop: 10 }} /> : null}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export default Typewriter;
