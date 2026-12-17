import { Easing, interpolate } from "remotion";

/* 16 个新动效预设共用的常量与小工具（仅依赖 remotion） */

export const BLUE = "#3978F6";
export const BLUE_DEEP = "#1F4FD8";
export const BLUE_SOFT = "#8FB4FF";
export const BLUE_PALE = "#DCE8FF";
export const INK = "#172033";
export const INK_SOFT = "#4B586E";
export const CORAL = "#FF6B4A";
export const MINT = "#1FC8A9";
export const AMBER = "#FFB020";

export const SANS = '"Microsoft YaHei", "PingFang SC", "Noto Sans SC", "Heiti SC", sans-serif';
export const MONO = '"Consolas", "SF Mono", "Menlo", "Courier New", monospace';

export const EASE = Easing.bezier(0.16, 1, 0.3, 1);
export const EASE_IO = Easing.bezier(0.65, 0, 0.35, 1);
export const EASE_IN = Easing.bezier(0.55, 0, 1, 0.45);
export const EASE_OUT = Easing.bezier(0.22, 1, 0.36, 1);

/** 把 frame 从 [start, end] 映射到 0→1（两端裁切，默认缓出） */
export const p = (frame: number, start: number, end: number, easing: (t: number) => number = EASE) =>
  interpolate(frame, [start, end], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing,
  });

/** 在 [start, end] 区间内淡出 */
export const fadeOut = (frame: number, start: number, end: number) => 1 - p(frame, start, end, EASE_IO);

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
