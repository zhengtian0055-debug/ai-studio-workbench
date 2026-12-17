import React from "react";
import { AbsoluteFill, random, useCurrentFrame } from "remotion";
import { BLUE, EASE, EASE_IO, INK, SANS, p } from "./common";

const W = 1080;
const CX = 540;
const CY = 940;
const FS = 88; // 字号（中文全角 = 1em）

type Props = { before?: string; mark?: string; after?: string };

/** 带手绘抖动的椭圆路径（起笔在左上，绕 380° 后略微重叠收笔） */
const sketchEllipse = (cx: number, cy: number, rx: number, ry: number, seed: string) => {
  const n = 48;
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = -Math.PI * 0.75 + t * Math.PI * 2 * 1.06;
    const wob = 1 + (random(`${seed}-w${i % 12}`) - 0.5) * 0.09;
    const grow = 1 + t * 0.05;
    pts.push([cx + Math.cos(a) * rx * wob * grow, cy + Math.sin(a) * ry * wob * grow]);
  }
  const end = pts[pts.length - 1];
  return { d: pts.map(([x, y], i) => `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`).join(" "), end };
};

/** 手绘下划线：略微起伏，两端上扬 */
const sketchLine = (x0: number, x1: number, y: number, seed: string) => {
  const n = 24;
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = x0 + (x1 - x0) * t;
    const lift = Math.sin(t * Math.PI) * -6 + Math.abs(t - 0.5) * 16;
    const jitter = (random(`${seed}-l${i}`) - 0.5) * 4;
    pts.push([x, y + lift + jitter]);
  }
  return pts.map(([x, y], i) => `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
};

/**
 * 手绘圈注：一行字先淡入，随后蓝色马克笔在关键词上手绘出一个圈，再给整行拉一道下划线（路径描边逐帧画出）。
 */
export const SketchMark: React.FC<Props> = ({ before = "这个方法", mark = "真的有效", after = "" }) => {
  const frame = useCurrentFrame();
  const total = Array.from(before).length + Array.from(mark).length + Array.from(after).length;
  const lineW = total * FS;
  const x0 = CX - lineW / 2;
  const markX = x0 + Array.from(before).length * FS;
  const markW = Array.from(mark).length * FS;

  const textIn = p(frame, 0, 14, EASE);
  const circle = p(frame, 16, 44, EASE_IO);
  const line = p(frame, 40, 58, EASE_IO);
  const ink = 0.86;
  const { d: circlePath, end: inkDot } = sketchEllipse(markX + markW / 2, CY - 4, markW / 2 + 30, FS * 0.82, "c");
  const linePath = sketchLine(x0 - 20, x0 + lineW + 20, CY + FS * 0.95, "u");

  return (
    <AbsoluteFill style={{ fontFamily: SANS }}>
      <svg width={W} height={1920} style={{ position: "absolute", inset: 0 }}>
        <g opacity={textIn} transform={`translate(0 ${(1 - textIn) * 24})`}>
          <text x={x0} y={CY + FS * 0.35} fontSize={FS} fontWeight={700} fill={INK} letterSpacing={0}>
            {before}
            <tspan fill={BLUE}>{mark}</tspan>
            {after}
          </text>
        </g>
        {/* 下划线 */}
        <path d={linePath} fill="none" stroke={BLUE} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" opacity={ink} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - line} />
        {/* 关键词圈注 */}
        <path d={circlePath} fill="none" stroke={BLUE} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" opacity={ink} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - circle} />
        {/* 圈注收笔处的小墨点 */}
        <circle cx={inkDot[0]} cy={inkDot[1]} r={5} fill={BLUE} opacity={ink * p(frame, 42, 46, EASE)} />
      </svg>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1120, textAlign: "center", fontSize: 30, letterSpacing: 10, color: "#6B7A93", opacity: p(frame, 50, 64, EASE) }}>
        划重点
      </div>
    </AbsoluteFill>
  );
};

export default SketchMark;
