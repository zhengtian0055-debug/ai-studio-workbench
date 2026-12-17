import React from "react";
import {
  AbsoluteFill,
  Easing,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import Robot, { RobotExpr } from "./Robot";
import {
  COLORS,
  DEFAULT_PROMO_DATA,
  FONT,
  PromoData,
  SCENE_CLIPS,
  SubtitleCue,
} from "./promo-data";

const P = COLORS;
const CLAMP = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const T = (sec: number) => Math.round(sec * 30);
const EASE = Easing.bezier(0.22, 1, 0.36, 1);

const pop = (f: number, start: number, damping = 13, stiffness = 190) =>
  spring({ frame: f - start, fps: 30, config: { damping, stiffness, mass: 0.7 } });

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

const fade = (f: number, start: number, dur = 10) =>
  interpolate(f, [start, start + dur], [0, 1], CLAMP);

type MixData = PromoData;

const mergeData = (promo?: Partial<PromoData>): MixData => ({
  ...DEFAULT_PROMO_DATA,
  ...(promo || {}),
  entry: { ...DEFAULT_PROMO_DATA.entry, ...(promo?.entry || {}) },
  copy: { ...DEFAULT_PROMO_DATA.copy, ...(promo?.copy || {}) },
  subtitleCues: promo?.subtitleCues?.length ? promo.subtitleCues : DEFAULT_PROMO_DATA.subtitleCues,
  formula: promo?.formula?.length ? promo.formula : DEFAULT_PROMO_DATA.formula,
});

/* ================================== shared ================================= */

const Backdrop: React.FC<{ f: number; variant?: "blue" | "warm" | "cool" }> = ({ f, variant = "blue" }) => {
  const base =
    variant === "warm"
      ? "linear-gradient(170deg, #F2F8FF 0%, #F6F8FD 40%, #FFF2E3 100%)"
      : variant === "cool"
        ? "linear-gradient(168deg, #F8FBFF 0%, #EDF4FE 48%, #E1ECFB 100%)"
        : "linear-gradient(165deg, #FAFCFF 0%, #F2F6FD 55%, #EAF1FC 100%)";
  const da = Math.sin(f * 0.018) * 60;
  const db = Math.cos(f * 0.014) * 52;
  return (
    <AbsoluteFill style={{ background: base }}>
      <div style={{ position: "absolute", left: -180 + da, top: -150 + db * 0.4, width: 780, height: 780, borderRadius: "50%", background: "radial-gradient(closest-side, rgba(57,120,246,0.20), rgba(57,120,246,0))", filter: "blur(4px)" }} />
      <div style={{ position: "absolute", right: -230 - db, top: 760 + da * 0.5, width: 840, height: 840, borderRadius: "50%", background: "radial-gradient(closest-side, rgba(255,138,61,0.16), rgba(255,138,61,0))", filter: "blur(6px)" }} />
      <div style={{ position: "absolute", left: 130 + db * 0.6, bottom: -280, width: 720, height: 720, borderRadius: "50%", background: "radial-gradient(closest-side, rgba(57,120,246,0.10), rgba(57,120,246,0))" }} />
      <AbsoluteFill
        style={{
          backgroundImage: "radial-gradient(rgba(23,32,51,0.06) 1.4px, transparent 1.4px)",
          backgroundSize: "44px 44px",
          maskImage: "linear-gradient(180deg, rgba(0,0,0,0.85), rgba(0,0,0,0.14) 68%, transparent)",
          WebkitMaskImage: "linear-gradient(180deg, rgba(0,0,0,0.85), rgba(0,0,0,0.14) 68%, transparent)",
        }}
      />
      <svg width="1080" height="1920" style={{ position: "absolute", inset: 0 }}>
        <circle cx={965 + da} cy={156} r="118" fill="none" stroke="rgba(57,120,246,0.11)" strokeWidth="22" />
        <circle cx={965 + da} cy={156} r="184" fill="none" stroke="rgba(57,120,246,0.06)" strokeWidth="10" />
        <circle cx={54 - db} cy={1460} r="90" fill="none" stroke="rgba(255,138,61,0.13)" strokeWidth="16" />
      </svg>
    </AbsoluteFill>
  );
};

const SceneEnter: React.FC<{ f: number; color?: string }> = ({ f, color = "#DCE9FF" }) => {
  if (f > 8) return null;
  const o = Math.max(0, 1 - f / 8) * 0.9;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 96,
        pointerEvents: "none",
        background: `linear-gradient(120deg, #FFFFFF 0%, ${color} 55%, #FFFFFF 100%)`,
        opacity: o,
      }}
    />
  );
};

const Sparkle: React.FC<{ x: number; y: number; size?: number; color?: string; opacity?: number; rot?: number }> = ({
  x,
  y,
  size = 28,
  color = P.orange,
  opacity = 1,
  rot = 0,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ position: "absolute", left: x - size / 2, top: y - size / 2, opacity, zIndex: 80, pointerEvents: "none", transform: `rotate(${rot}deg)` }}>
    <path d="M12 0 L14.6 9.4 L24 12 L14.6 14.6 L12 24 L9.4 14.6 L0 12 L9.4 9.4 Z" fill={color} />
  </svg>
);

const Bubble: React.FC<{
  children: React.ReactNode;
  x: number;
  y: number;
  w: number;
  f: number;
  appear: number;
  tail?: "left" | "right" | "bottom-left" | "bottom-right";
  fontSize?: number;
  z?: number;
}> = ({ children, x, y, w, f, appear, tail = "bottom-left", fontSize = 30, z = 58 }) => {
  const p = pop(f, appear, 11, 220);
  if (f < appear) return null;
  const tails: Record<string, React.CSSProperties> = {
    "bottom-left": { left: 40, bottom: -14, transform: "rotate(45deg)" },
    "bottom-right": { right: 40, bottom: -14, transform: "rotate(45deg)" },
    left: { left: -14, top: 36, transform: "rotate(45deg)" },
    right: { right: -14, top: 36, transform: "rotate(45deg)" },
  };
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        zIndex: z,
        opacity: Math.min(1, p * 1.8),
        transform: `scale(${0.78 + 0.22 * p}) translateY(${(1 - p) * 10}px)`,
        transformOrigin: "10% 100%",
      }}
    >
      <div
        style={{
          position: "relative",
          background: "#FFFDF8",
          color: P.ink,
          borderRadius: 24,
          padding: "14px 20px",
          border: `3.5px solid ${P.orange}`,
          boxShadow: "0 16px 34px rgba(23,32,51,0.16)",
          fontSize,
          fontWeight: 900,
          lineHeight: 1.28,
          fontFamily: FONT,
          textAlign: "center",
          whiteSpace: "pre-line",
        }}
      >
        {children}
        <div style={{ position: "absolute", width: 22, height: 22, background: "#FFFDF8", borderRight: `3.5px solid ${P.orange}`, borderBottom: `3.5px solid ${P.orange}`, ...tails[tail] }} />
      </div>
    </div>
  );
};

const Callout: React.FC<{
  x: number;
  y: number;
  label: string;
  at: number;
  f: number;
  color?: string;
  side?: "left" | "right" | "top" | "bottom";
}> = ({ x, y, label, at, f, color = P.blue, side = "left" }) => {
  if (f < at) return null;
  const p = pop(f, at, 12, 210);
  const pulse = ((f - at) % 36) / 36;
  const labelPos: React.CSSProperties =
    side === "left"
      ? { right: 38, top: "50%", transform: "translateY(-50%)" }
      : side === "right"
        ? { left: 38, top: "50%", transform: "translateY(-50%)" }
        : side === "top"
          ? { bottom: 38, left: "50%", transform: "translateX(-50%)" }
          : { top: 38, left: "50%", transform: "translateX(-50%)" };
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 0, height: 0, zIndex: 48, pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: -26 - pulse * 22, top: -26 - pulse * 22, width: 52 + pulse * 44, height: 52 + pulse * 44, borderRadius: "50%", border: `3px solid ${color}`, opacity: (1 - pulse) * 0.55 }} />
      <div style={{ position: "absolute", left: -15, top: -15, width: 30, height: 30, borderRadius: "50%", background: color, border: "4px solid #FFFFFF", boxShadow: `0 6px 16px ${color}66`, transform: `scale(${0.6 + 0.4 * Math.min(1, p)})` }} />
      <div
        style={{
          position: "absolute",
          ...labelPos,
          display: "flex",
          alignItems: "center",
          gap: 9,
          padding: "9px 16px",
          borderRadius: 14,
          background: "#FFFFFF",
          border: `2px solid ${color}`,
          boxShadow: "0 12px 28px rgba(23,32,51,0.16)",
          fontSize: 25,
          fontWeight: 800,
          color: P.ink,
          fontFamily: FONT,
          whiteSpace: "nowrap",
          opacity: Math.min(1, p * 1.8),
          scale: `${0.86 + 0.14 * p}`,
        }}
      >
        <span style={{ width: 10, height: 10, borderRadius: 5, background: color, display: "inline-block" }} />
        {label}
      </div>
    </div>
  );
};

/* --------------------------- 实操教程场景骨架 --------------------------- */

const WIN = { left: 32, top: 168, width: 1016, height: 940, pad: 6, chrome: 42 };

const rawToFrame = (rx: number, ry: number, scrollRaw: number, zoom = 1) => {
  const innerW = WIN.width - WIN.pad * 2;
  const s = innerW / 1080;
  return {
    x: WIN.left + WIN.pad + innerW / 2 + (rx * s - innerW / 2) * zoom,
    y: WIN.top + WIN.pad + WIN.chrome + (ry - scrollRaw) * s * zoom,
  };
};

const WindowCard: React.FC<{
  src: string;
  f: number;
  scroll: number;
  zoom?: number;
  top?: number;
  height?: number;
  label?: string;
  appear?: number;
}> = ({ src, f, scroll, zoom = 1, top = WIN.top, height = WIN.height, label = "AI STUDIO 工作台 · 真实界面录制", appear = 0 }) => {
  const p = pop(f, appear, 15, 170);
  const innerW = WIN.width - WIN.pad * 2;
  const chrome = WIN.chrome;
  const s = innerW / 1080;
  const sweep = (((f - 16) % 120) + 120) % 120 / 120;
  return (
    <div
      style={{
        position: "absolute",
        left: WIN.left,
        top,
        width: WIN.width,
        height,
        padding: WIN.pad,
        boxSizing: "border-box",
        borderRadius: 34,
        background: "#FFFFFF",
        boxShadow: "0 34px 80px rgba(23,32,51,0.16), 0 6px 18px rgba(23,32,51,0.07)",
        border: "1.5px solid #DDE7F4",
        opacity: Math.min(1, p * 2),
        transform: `translateY(${(1 - p) * 48}px) scale(${0.962 + 0.038 * p})`,
        transformOrigin: "50% 38%",
        zIndex: 12,
      }}
    >
      <div style={{ width: "100%", height: "100%", borderRadius: 27, overflow: "hidden", border: "1.5px solid #E5ECF7", display: "flex", flexDirection: "column", background: "#F2F5FA" }}>
        <div style={{ height: chrome, flex: `0 0 ${chrome}px`, background: "#FFFFFF", borderBottom: "1.5px solid #E8EEF7", display: "flex", alignItems: "center", gap: 9, padding: "0 16px", boxSizing: "border-box" }}>
          <span style={{ width: 13, height: 13, borderRadius: 7, background: "#FF6B5E" }} />
          <span style={{ width: 13, height: 13, borderRadius: 7, background: "#FFC24B" }} />
          <span style={{ width: 13, height: 13, borderRadius: 7, background: "#3BC48A" }} />
          <span style={{ marginLeft: 8, fontSize: 19, fontWeight: 700, color: "#6B7A90", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{label}</span>
          <span style={{ marginLeft: "auto", fontSize: 16, fontWeight: 800, color: P.blueDark, background: P.blueSoft, borderRadius: 8, padding: "3px 10px", fontFamily: "Consolas, monospace", whiteSpace: "nowrap" }}>1080×1920</span>
        </div>
        <div style={{ position: "relative", flex: 1, overflow: "hidden", background: "#F5F7FB" }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: innerW, transform: `translateY(${-scroll * s}px) scale(${zoom})`, transformOrigin: "50% 0%" }}>
            <OffthreadVideo src={staticFile(src)} muted style={{ width: innerW, height: 1920 * s, display: "block" }} />
          </div>
          <div style={{ position: "absolute", top: 0, bottom: 0, width: 240, left: `${-34 + sweep * 138}%`, transform: "skewX(-18deg)", background: "linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.34), rgba(255,255,255,0))", pointerEvents: "none", zIndex: 5 }} />
        </div>
      </div>
    </div>
  );
};

const StepHeader: React.FC<{ num: string; title: string; note?: string; f: number }> = ({ num, title, note, f }) => {
  const p1 = pop(f, 1, 14, 190);
  const p2 = pop(f, 4, 13, 200);
  return (
    <>
      <div style={{ position: "absolute", top: 26, left: 40, right: 40, display: "flex", alignItems: "center", justifyContent: "space-between", zIndex: 52, opacity: Math.min(1, p1 * 1.8), transform: `translateY(${(1 - p1) * -16}px)` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 46, height: 46, borderRadius: 13, background: P.blue, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 8px 18px rgba(57,120,246,0.28)" }}>
            <svg width="18" height="20" viewBox="0 0 18 20"><polygon points="2,1.5 16.5,10 2,18.5" fill="#FFFFFF" /></svg>
          </div>
          <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.12 }}>
            <strong style={{ fontSize: 22, fontWeight: 900, color: P.ink, letterSpacing: 1.2 }}>AI STUDIO</strong>
            <span style={{ fontSize: 16, fontWeight: 600, color: P.sub }}>实操教程 · 真实工作台录制</span>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 18px", borderRadius: 999, background: "#FFFFFF", border: "1.5px solid #D9E4F5", boxShadow: "0 6px 16px rgba(23,32,51,0.06)" }}>
          <span style={{ width: 9, height: 9, borderRadius: 5, background: P.orange }} />
          <span style={{ fontSize: 21, fontWeight: 900, color: P.blueDark, fontFamily: "Consolas, 'Microsoft YaHei', monospace", letterSpacing: 0.6 }}>STEP {num} / 07</span>
        </div>
      </div>
      <div style={{ position: "absolute", top: 86, left: 40, right: 40, display: "flex", alignItems: "baseline", gap: 16, zIndex: 52, opacity: Math.min(1, p2 * 1.8), transform: `translateY(${(1 - p2) * 18}px)` }}>
        <span style={{ fontSize: 49, fontWeight: 900, color: P.blue, fontFamily: "Consolas, 'Microsoft YaHei', monospace", letterSpacing: -1 }}>{num}</span>
        <span style={{ fontSize: 49, fontWeight: 900, color: P.ink, letterSpacing: 1 }}>{title}</span>
        {note ? <span style={{ marginLeft: "auto", fontSize: 22, fontWeight: 700, color: P.sub, whiteSpace: "nowrap" }}>{note}</span> : null}
      </div>
    </>
  );
};

const Mascot: React.FC<{
  f: number;
  expr: RobotExpr;
  bubble?: React.ReactNode;
  bubbleAt?: number;
  bubbleW?: number;
  bubbleFont?: number;
  cap?: boolean;
  megaphone?: boolean;
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  hideAt?: number;
}> = ({ f, expr, bubble, bubbleAt = 10, bubbleW = 320, bubbleFont = 29, cap, megaphone, x = 22, y = 874, w = 208, h = 260, hideAt }) => {
  const out = hideAt == null ? 0 : clamp01((f - hideAt) / 10);
  if (hideAt != null && f >= hideAt + 10) return null;
  return (
    <div style={{ position: "absolute", inset: 0, zIndex: 44, opacity: 1 - out, transform: `translateY(${out * 30}px) scale(${1 - 0.06 * out})`, transformOrigin: "15% 100%" }}>
      <div style={{ position: "absolute", left: x, top: y, width: w, height: h, zIndex: 44, filter: "drop-shadow(0 16px 20px rgba(23,32,51,0.16))" }}>
        <Robot expr={expr} frame={f} width={w} height={h} badge={false} cap={cap} megaphone={megaphone} />
      </div>
      {bubble ? (
        <Bubble x={x + w + 2} y={y + 12} w={bubbleW} appear={bubbleAt} f={f} fontSize={bubbleFont} tail="bottom-left">
          {bubble}
        </Bubble>
      ) : null}
    </div>
  );
};

const TutorialCard: React.FC<{ f: number; title: string; steps: { text: string; at: number }[]; top?: number }> = ({ f, title, steps, top = 1152 }) => {
  const headP = pop(f, 3, 14, 190);
  return (
    <div
      style={{
        position: "absolute",
        left: 36,
        top,
        width: 1008,
        boxSizing: "border-box",
        padding: "18px 26px 18px",
        borderRadius: 26,
        background: "rgba(255,255,255,0.95)",
        border: "1.5px solid #DCE6F4",
        boxShadow: "0 18px 46px rgba(23,32,51,0.10)",
        zIndex: 42,
        opacity: Math.min(1, headP * 2),
        transform: `translateY(${(1 - headP) * 34}px)`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
        <span style={{ padding: "4px 13px", borderRadius: 999, background: P.blue, color: "#FFFFFF", fontSize: 19, fontWeight: 800, letterSpacing: 1 }}>操作步骤</span>
        <span style={{ fontSize: 28, fontWeight: 900, color: P.ink }}>{title}</span>
        <span style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 7, fontSize: 18, fontWeight: 700, color: "#8B97AA" }}>
          <span style={{ width: 8, height: 8, borderRadius: 4, background: P.green }} />
          跟着做
        </span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
        {steps.map((s, i) => {
          if (f < s.at) return <div key={i} style={{ height: 44 }} />;
          const p = pop(f, s.at, 12, 220);
          const last = i === steps.length - 1;
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 13, height: 44, opacity: Math.min(1, p * 1.8), transform: `translateX(${(1 - p) * 36}px)` }}>
              <span style={{ width: 36, height: 36, flex: "0 0 36px", borderRadius: 12, background: last ? P.orangeSoft : P.blueSoft, color: last ? P.orangeDeep : P.blueDark, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, fontWeight: 900 }}>{i + 1}</span>
              <span style={{ fontSize: 29, fontWeight: 800, color: "#22304A", lineHeight: 1.2, whiteSpace: "nowrap" }}>{s.text}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const CornerChip: React.FC<{ f: number; at: number; text: string; accent?: string; top?: number; right?: number }> = ({ f, at, text, accent = P.blue, top = 1028, right = 44 }) => {
  const p = pop(f, at, 13, 200);
  if (f < at) return null;
  return (
    <div
      style={{
        position: "absolute",
        right,
        top,
        zIndex: 46,
        display: "flex",
        alignItems: "center",
        gap: 11,
        padding: "11px 20px",
        borderRadius: 16,
        background: "rgba(255,255,255,0.97)",
        border: `2px solid ${accent}`,
        boxShadow: "0 12px 28px rgba(23,32,51,0.13)",
        fontSize: 24,
        fontWeight: 800,
        color: P.ink,
        fontFamily: FONT,
        whiteSpace: "nowrap",
        opacity: Math.min(1, p * 1.7),
        transform: `translateY(${(1 - p) * 22}px) scale(${0.9 + 0.1 * p})`,
        transformOrigin: "100% 50%",
      }}
    >
      <span style={{ width: 11, height: 11, borderRadius: 6, background: accent, flexShrink: 0 }} />
      {text}
    </div>
  );
};

type CalloutSpec = {
  rx: number;
  ry: number;
  label: string;
  at: number;
  to?: number;
  color?: string;
  side?: "left" | "right" | "top" | "bottom";
};

const StepScene: React.FC<{
  num: string;
  title: string;
  note?: string;
  clip: string;
  dur: number;
  scrollFrom: number;
  scrollTo: number;
  scrollAt: [number, number];
  zoomFrom?: number;
  zoomTo?: number;
  callouts?: CalloutSpec[];
  tutorial: { title: string; steps: { text: string; at: number }[] };
  robot: RobotExpr;
  cap?: boolean;
  megaphone?: boolean;
  bubble: React.ReactNode;
  bubbleAt?: number;
  bubbleFont?: number;
  bubbleW?: number;
  chip?: { t: string; at: number; accent?: string };
  winLabel?: string;
  hideAt?: number;
}> = (p) => {
  const f = useCurrentFrame();
  const sp = clamp01((f - p.scrollAt[0]) / Math.max(1, p.scrollAt[1] - p.scrollAt[0]));
  const scroll = p.scrollFrom + (p.scrollTo - p.scrollFrom) * EaseInOut(sp);
  const zp = clamp01(f / p.dur);
  const zoom = (p.zoomFrom ?? 1) + ((p.zoomTo ?? 1.035) - (p.zoomFrom ?? 1)) * zp;
  return (
    <AbsoluteFill style={{ fontFamily: FONT, overflow: "hidden" }}>
      <Backdrop f={f} />
      <WindowCard src={p.clip} f={f} scroll={scroll} zoom={zoom} label={p.winLabel} />
      <StepHeader num={p.num} title={p.title} note={p.note} f={f} />
      <Mascot f={f} expr={p.robot} cap={p.cap} megaphone={p.megaphone} bubble={p.bubble} bubbleAt={p.bubbleAt} bubbleFont={p.bubbleFont} bubbleW={p.bubbleW} hideAt={p.hideAt} />
      <TutorialCard f={f} title={p.tutorial.title} steps={p.tutorial.steps} />
      {p.chip ? <CornerChip f={f} at={p.chip.at} text={p.chip.t} accent={p.chip.accent} /> : null}
      {(p.callouts || []).map((c, i) => {
        if (c.to != null && f > c.to) return null;
        const pt = rawToFrame(c.rx, c.ry, scroll, zoom);
        return <Callout key={i} x={pt.x} y={pt.y} label={c.label} at={c.at} f={f} color={c.color} side={c.side} />;
      })}
      <SceneEnter f={f} />
    </AbsoluteFill>
  );
};

function EaseInOut(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/* --------------------------------- 文件位置 --------------------------------- */

/* --------------------------------- Scene 01 -------------------------------- */

const PILE = [
  { n: 1, x: 40, y: 402, w: 246, rot: -12, tag: "JPG", tagColor: "#9CC0FF", from: -220, s: 2 },
  { n: 2, x: 780, y: 372, w: 240, rot: 10, tag: "MOV", tagColor: "#FFB27A", from: 240, s: 5 },
  { n: 3, x: 152, y: 588, w: 256, rot: 6, tag: "HEIC", tagColor: "#7FE3C4", from: -160, s: 8 },
  { n: 4, x: 612, y: 566, w: 246, rot: -8, tag: "JPG", tagColor: "#9CC0FF", from: 200, s: 11 },
  { n: 5, x: 36, y: 818, w: 228, rot: 13, tag: "MP4", tagColor: "#FFB27A", from: -240, s: 14 },
  { n: 6, x: 800, y: 812, w: 224, rot: -6, tag: "JPG", tagColor: "#9CC0FF", from: 250, s: 17 },
  { n: 7, x: 388, y: 438, w: 246, rot: 2, tag: "SRT", tagColor: "#FFFFFF", from: 40, s: 20 },
  { n: 8, x: 356, y: 742, w: 256, rot: -3, tag: "LIVE", tagColor: "#FFB27A", from: -60, s: 23 },
];

const Scene01: React.FC = () => {
  const f = useCurrentFrame();
  const titleP = pop(f, 3, 13, 180);
  const line2P = pop(f, 9, 11, 190);
  const robotP = pop(f, 27, 10, 175);
  const robotIn = f >= 27;
  const expr: RobotExpr = f < 42 ? "confused" : f < 124 ? "overload" : "confused";

  return (
    <AbsoluteFill style={{ fontFamily: FONT, overflow: "hidden" }}>
      <Backdrop f={f} variant="warm" />
      {/* warm glow behind the laptop */}
      <div style={{ position: "absolute", left: 150, top: 880, width: 780, height: 780, borderRadius: "50%", background: "radial-gradient(closest-side, rgba(255,138,61,0.18), rgba(255,138,61,0))" }} />

      {/* hook headline */}
      <div style={{ position: "absolute", top: 78, width: "100%", display: "flex", justifyContent: "center" }}>
        <div
          style={{
            padding: "9px 24px",
            borderRadius: 999,
            background: "#FFFFFF",
            border: "2px solid #FFD3B3",
            color: P.orangeDeep,
            fontSize: 27,
            fontWeight: 800,
            letterSpacing: 2,
            boxShadow: "0 8px 22px rgba(255,138,61,0.12)",
            opacity: Math.min(1, titleP * 1.6),
            transform: `translateY(${(1 - titleP) * -18}px)`,
          }}
        >
          每个创作者的日常
        </div>
      </div>
      <div style={{ position: "absolute", top: 144, width: "100%", textAlign: "center", opacity: Math.min(1, titleP * 1.7), transform: `translateY(${(1 - titleP) * 26}px)` }}>
        <div style={{ fontSize: 82, fontWeight: 900, color: P.ink, lineHeight: 1.15, letterSpacing: 1 }}>想做个视频，</div>
      </div>
      <div style={{ position: "absolute", top: 246, width: "100%", textAlign: "center", opacity: Math.min(1, line2P * 1.7), transform: `scale(${0.82 + 0.18 * line2P})`, transformOrigin: "50% 50%" }}>
        <div style={{ fontSize: 88, fontWeight: 900, color: P.ink, lineHeight: 1.15, letterSpacing: 1 }}>
          结果素材<span style={{ color: P.orange }}>堆成了山</span>
        </div>
        <div style={{ margin: "6px auto 0", width: 560 * pop(f, 13, 14, 160), height: 12, borderRadius: 6, background: "linear-gradient(90deg, rgba(255,138,61,0), rgba(255,138,61,0.75), rgba(255,138,61,0))" }} />
      </div>

      {/* photo pile */}
      {PILE.map((p, i) => {
        const sp = pop(f, p.s, 12, 210);
        const landed = f > p.s + 14;
        const wob = landed ? Math.sin((f + i * 11) * 0.075) * 0.7 : 0;
        const h = p.w * (4 / 3);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: p.x,
              top: p.y + Math.sin((f + i * 9) * 0.05) * 3,
              width: p.w,
              height: h,
              zIndex: 4 + i,
              opacity: Math.min(1, sp * 2),
              transform: `translate(${(1 - sp) * p.from}px, ${(1 - sp) * -110}px) rotate(${p.rot + wob + (1 - sp) * p.rot * 2.2}deg) scale(${0.82 + 0.18 * sp})`,
              borderRadius: 16,
              background: "#FFFFFF",
              padding: 9,
              boxSizing: "border-box",
              boxShadow: "0 16px 34px rgba(23,32,51,0.16), 0 3px 8px rgba(23,32,51,0.08)",
              border: "1px solid #E7EDF6",
            }}
          >
            <img src={staticFile(`photos/p${p.n}.jpg`)} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 10, display: "block" }} />
            <div style={{ position: "absolute", left: 18, bottom: 16, padding: "4px 12px", borderRadius: 8, background: "rgba(23,32,51,0.84)", color: p.tagColor, fontSize: 19, fontWeight: 900, letterSpacing: 1, fontFamily: "Consolas, monospace" }}>{p.tag}</div>
          </div>
        );
      })}

      {/* floating file chips */}
      {[
        { t: "视频_01.MP4", x: 36, y: 556, rot: -7, s: 14, c: P.blue },
        { t: "字幕_final.srt", x: 738, y: 610, rot: 5, s: 20, c: P.green },
        { t: "照片_2026.HEIC", x: 34, y: 1010, rot: -9, s: 26, c: P.orange },
      ].map((c, i) => {
        const sp = pop(f, c.s, 12, 200);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: c.x,
              top: c.y,
              zIndex: 18,
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "9px 16px",
              borderRadius: 14,
              background: "#FFFFFF",
              border: "1.5px solid #DCE6F4",
              color: P.ink,
              fontSize: 22,
              fontWeight: 800,
              fontFamily: "Consolas, 'Microsoft YaHei', monospace",
              opacity: Math.min(1, sp * 1.7),
              transform: `rotate(${c.rot}deg) scale(${0.8 + 0.2 * sp}) translateY(${Math.sin((f + i * 30) * 0.1) * 4}px)`,
              boxShadow: "0 10px 24px rgba(23,32,51,0.14)",
            }}
          >
            <span style={{ width: 10, height: 10, borderRadius: 5, background: c.c, display: "inline-block" }} />
            {c.t}
          </div>
        );
      })}

      {/* laptop */}
      <div style={{ position: "absolute", left: 214, top: 1022, width: 652, height: 424, zIndex: 15, borderRadius: 30, background: "#FFFFFF", border: "4px solid #D7E3F3", boxShadow: "0 34px 66px rgba(23,32,51,0.20)", padding: 18, boxSizing: "border-box" }}>
        <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: 18, background: "linear-gradient(160deg,#EEF5FF,#E3EEFF 60%,#F7FAFF)", border: "1.5px solid #D6E4FA", display: "flex", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 14, paddingBottom: 58, boxSizing: "border-box", overflow: "hidden" }}>
          <div style={{ width: 50, height: 50, borderRadius: 15, background: P.blue, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 10px 24px rgba(57,120,246,0.35)", flexShrink: 0 }}>
            <svg width="20" height="22" viewBox="0 0 26 28"><polygon points="3,2 24,14 3,26" fill="#FFFFFF" /></svg>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
            <div style={{ fontSize: 27, fontWeight: 900, color: P.ink, letterSpacing: 2.5, lineHeight: 1.1 }}>AI STUDIO</div>
            <div style={{ fontSize: 18, fontWeight: 600, color: P.sub, whiteSpace: "nowrap" }}>正在启动视频创作工作流…</div>
          </div>
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 14, display: "flex", justifyContent: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 9, padding: "7px 20px", borderRadius: 999, background: "#FFFFFF", border: "1.5px solid #DCE6F4", fontSize: 22, fontWeight: 800, color: P.ink, boxShadow: "0 6px 16px rgba(23,32,51,0.07)" }}>
              <span style={{ width: 10, height: 10, borderRadius: 5, background: P.orange, opacity: robotIn ? 0.55 + 0.45 * Math.abs(Math.sin(f * 0.24)) : 0.4 }} />
              小剪 · {robotIn ? "正在弹出" : "待机中"}
            </div>
          </div>
        </div>
      </div>
      <div style={{ position: "absolute", left: 158, top: 1446, width: 764, height: 30, borderRadius: "8px 8px 26px 26px", background: "linear-gradient(180deg,#E9F0FA,#C8D7EB)", boxShadow: "0 18px 36px rgba(23,32,51,0.16)", zIndex: 14 }} />
      <div style={{ position: "absolute", left: 472, top: 1446, width: 136, height: 10, borderRadius: "0 0 8px 8px", background: "#BFCFE6", zIndex: 15 }} />

      {/* robot pops out */}
      {robotIn && (
        <div
          style={{
            position: "absolute",
            left: 314,
            top: 742,
            width: 452,
            height: 565,
            zIndex: 30,
            opacity: Math.min(1, robotP * 2.2),
            transform: `translateY(${(1 - robotP) * 180}px) scale(${0.34 + 0.66 * robotP})`,
            transformOrigin: "50% 100%",
            filter: "drop-shadow(0 18px 22px rgba(23,32,51,0.16))",
          }}
        >
          <Robot expr={expr} frame={f} width={452} height={565} badge={false} />
        </div>
      )}
      <Bubble x={632} y={790} w={392} f={f} appear={46} tail="bottom-left" fontSize={35}>
        这……这么多？！
      </Bubble>

      {f >= 27 && f < 62 && (
        <>
          <Sparkle x={296} y={838} size={36} opacity={interpolate(f, [27, 32, 58], [0, 1, 0], CLAMP)} rot={f * 4} />
          <Sparkle x={784} y={770} size={28} opacity={interpolate(f, [29, 34, 60], [0, 1, 0], CLAMP)} color={P.blue} rot={-f * 3} />
          <Sparkle x={796} y={1010} size={24} opacity={interpolate(f, [31, 36, 62], [0, 1, 0], CLAMP)} color={P.green} rot={f * 5} />
        </>
      )}
      <SceneEnter f={f} color="#FFE4CE" />
    </AbsoluteFill>
  );
};

/* --------------------------------- Scene 02 -------------------------------- */

const STAGE_CHIPS = ["01 素材", "02 分析", "03 分镜", "04 动画", "05 视频", "06 音频", "07 交付"];

const Scene02: React.FC = () => {
  const f = useCurrentFrame();
  const winP = pop(f, 0, 16, 150);
  const headP = pop(f, 3, 13, 190);
  return (
    <AbsoluteFill style={{ fontFamily: FONT, overflow: "hidden" }}>
      <Backdrop f={f} />
      <div style={{ position: "absolute", top: 38, width: "100%", display: "flex", justifyContent: "center" }}>
        <div style={{ padding: "8px 22px", borderRadius: 999, background: "#FFF4E9", border: "2px solid #FFD3B3", color: P.orangeDeep, fontSize: 25, fontWeight: 800, letterSpacing: 1, opacity: Math.min(1, winP * 1.6), transform: `translateY(${(1 - winP) * -14}px)` }}>
          我给自己造了一个 AI 视频工作室
        </div>
      </div>
      <div style={{ position: "absolute", top: 92, width: "100%", textAlign: "center", opacity: Math.min(1, headP * 1.7), transform: `translateY(${(1 - headP) * 20}px)` }}>
        <span style={{ fontSize: 58, fontWeight: 900, color: P.ink, letterSpacing: 1 }}>
          七个工位，<span style={{ color: P.blue }}>一条流水线</span>
        </span>
      </div>

      <div style={{ position: "absolute", top: 172, width: "100%", display: "flex", justifyContent: "center", gap: 8 }}>
        {STAGE_CHIPS.map((c, i) => {
          const sp = pop(f, 4 + i * 4, 12, 220);
          const isLast = i === STAGE_CHIPS.length - 1;
          return (
            <div
              key={c}
              style={{
                padding: "6px 12px",
                borderRadius: 999,
                background: isLast ? P.blue : "#FFFFFF",
                border: `1.5px solid ${isLast ? P.blue : "#DCE6F4"}`,
                color: isLast ? "#FFFFFF" : "#33425A",
                fontSize: 21,
                fontWeight: 800,
                opacity: Math.min(1, sp * 1.7),
                transform: `scale(${0.7 + 0.3 * sp}) translateY(${(1 - sp) * -12}px)`,
                boxShadow: "0 4px 12px rgba(23,32,51,0.06)",
              }}
            >
              {c}
            </div>
          );
        })}
      </div>

      <WindowCard src={SCENE_CLIPS.home} f={f} scroll={0} zoom={1 + 0.03 * clamp01(f / 180)} top={238} height={744} label="AI STUDIO 工作台 · 真实界面录制" />

      <Mascot f={f} expr="proud" x={22} y={864} w={288} h={360} bubble={"七个工位，\n一条流水线！"} bubbleAt={32} bubbleW={392} bubbleFont={33} />
      <CornerChip f={f} at={52} text="本地运行 · 真实页面" accent={P.green} top={1016} right={46} />
      <CornerChip f={f} at={74} text="接下来：7 步实操" accent={P.orange} top={1082} right={46} />

      {/* 7-step roadmap */}
      <div style={{ position: "absolute", left: 34, top: 1236, width: 1012, height: 84, borderRadius: 24, background: "rgba(255,255,255,0.95)", border: "1.5px solid #DCE6F4", boxShadow: "0 14px 36px rgba(23,32,51,0.09)", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 22px", boxSizing: "border-box", zIndex: 40 }}>
        <div style={{ position: "absolute", left: 42, right: 42, top: 41, height: 3, background: "#E3ECF8", borderRadius: 2 }} />
        {STAGE_CHIPS.map((c, i) => {
          const sp = pop(f, 76 + i * 6, 12, 220);
          const isLast = i === 6;
          return (
            <div key={c} style={{ position: "relative", display: "flex", alignItems: "center", gap: 8, opacity: Math.min(1, sp * 1.8), transform: `scale(${0.8 + 0.2 * sp})` }}>
              <span style={{ width: 34, height: 34, borderRadius: 17, background: isLast ? P.blue : P.blueSoft, color: isLast ? "#FFFFFF" : P.blueDark, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 17, fontWeight: 900, border: "3px solid #FFFFFF", boxShadow: "0 3px 8px rgba(23,32,51,0.08)" }}>{i + 1}</span>
              <span style={{ fontSize: 21, fontWeight: 800, color: isLast ? P.blueDark : P.ink, whiteSpace: "nowrap" }}>{c.slice(3)}</span>
            </div>
          );
        })}
      </div>
      {f >= 118 && (
        <div style={{ position: "absolute", top: 1346, width: "100%", textAlign: "center", fontSize: 25, fontWeight: 700, color: P.sub, opacity: fade(f, 118, 12) }}>
          接下来每一步都有「操作步骤」卡片，跟着点就行
        </div>
      )}
      <SceneEnter f={f} />
    </AbsoluteFill>
  );
};

/* ------------------------------ Scene 03 导入 ------------------------------ */

const Scene03: React.FC = () => (
  <StepScene
    num="01"
    title="导入素材"
    note="拖入 / 选择 · 自动归类"
    clip={SCENE_CLIPS.import}
    dur={210}
    scrollFrom={0}
    scrollTo={880}
    scrollAt={[118, 168]}
    zoomFrom={1}
    zoomTo={1.02}
    robot="working"
    bubble={"拖进来就行！"}
    bubbleAt={40}
    bubbleW={300}
    tutorial={{
      title: "把照片和视频放进工作台",
      steps: [
        { text: "点右上角「＋ 添加素材」", at: 14 },
        { text: "或把文件直接拖进虚线区域", at: 72 },
        { text: "自动归类缩略图，底部看导入进度", at: 132 },
      ],
    }}
    callouts={[
      { rx: 962, ry: 359, label: "① 点「＋ 添加素材」", at: 24, side: "left" },
      { rx: 226, ry: 360, label: "② 或拖拽文件到这里", at: 84, side: "top", color: P.orange },
    ]}
    chip={{ t: "HEIC / 实况照片都支持", at: 112, accent: P.green }}
  />
);

/* ------------------------------ Scene 04 分析 ------------------------------ */

const Scene04: React.FC = () => (
  <StepScene
    num="02"
    title="AI 素材分析"
    note="场景 · 主体 · 质量评分"
    clip={SCENE_CLIPS.analysis}
    dur={210}
    scrollFrom={54}
    scrollTo={54}
    scrollAt={[0, 1]}
    zoomFrom={1}
    zoomTo={1.045}
    robot="scanning"
    bubble={"我先看看\n画面里有什么…"}
    bubbleAt={16}
    bubbleW={320}
    bubbleFont={27}
    tutorial={{
      title: "让 AI 看懂每一张素材",
      steps: [
        { text: "点「分析全部未分析」或单张「开始分析」", at: 12 },
        { text: "看场景、主体、构图、质量评分", at: 78 },
        { text: "勾「用于分镜」留下好素材", at: 138 },
      ],
    }}
    callouts={[
      { rx: 962, ry: 257, label: "一键分析全部素材", at: 20, side: "left" },
      { rx: 810, ry: 334, label: "真实评分 8.5 / 10", at: 78, side: "left", color: P.green },
    ]}
    chip={{ t: "缺失字段如实标注 · 不编造", at: 150, accent: P.blue }}
  />
);

/* ------------------------------ Scene 05 分镜 ------------------------------ */

const Scene05: React.FC = () => (
  <StepScene
    num="03"
    title="智能分镜"
    note="选中镜头 · 改字幕 · 实时预览"
    clip={SCENE_CLIPS.storyboard}
    dur={240}
    scrollFrom={64}
    scrollTo={540}
    scrollAt={[116, 152]}
    zoomFrom={1}
    zoomTo={1.035}
    hideAt={128}
    robot="director"
    cap
    megaphone
    bubble={"这段留，\n这段改…"}
    bubbleAt={26}
    bubbleW={300}
    bubbleFont={29}
    tutorial={{
      title: "排好镜头，改好每一句字幕",
      steps: [
        { text: "点「AI 生成分镜」或「＋ 添加镜头」", at: 14 },
        { text: "左选镜头 → 下方改时长 / 动画 / 字幕", at: 96 },
        { text: "点「应用并保存」，拖动列表可排序", at: 164 },
      ],
    }}
    callouts={[
      { rx: 250, ry: 543, label: "① 选中镜头", at: 18, to: 106, side: "right" },
      { rx: 348, ry: 1350, label: "② 改字幕 → 预览实时更新", at: 132, side: "right" },
      { rx: 160, ry: 1433, label: "③ 点「应用并保存」", at: 164, side: "top", color: P.green },
    ]}
    chip={{ t: "4 镜 · 12.0 秒 · 可拖拽排序", at: 72, accent: P.blue }}
  />
);

/* --------------------------- Scene 06 动画 + 合成 --------------------------- */

const Scene06Motion: React.FC = () => (
  <StepScene
    num="04"
    title="动画制作"
    note="组合库 + AI 生成 + 实时调节"
    clip={SCENE_CLIPS.motion}
    dur={168}
    scrollFrom={560}
    scrollTo={900}
    scrollAt={[24, 42]}
    zoomFrom={1.03}
    zoomTo={0.94}
    hideAt={88}
    robot="director"
    cap
    megaphone
    bubble={"调速度、换底色\n预览马上变！"}
    bubbleAt={18}
    bubbleW={286}
    bubbleFont={28}
    tutorial={{
      title: "动画预览也能像剪辑软件一样调",
      steps: [
        { text: "暂停 / 逐帧 / 拖时间轴，细看每一帧", at: 4 },
        { text: "0.5×–2× 切速度、换底色，实时生效", at: 44 },
        { text: "写批注 →「标记当前帧」，自动存进项目", at: 116 },
      ],
    }}
    callouts={[
      { rx: 430, ry: 1756, label: "① 暂停 / 逐帧 / 拖时间轴", at: 98, side: "top", color: P.orange },
      { rx: 900, ry: 1756, label: "② 变速 / 换底色实时生效", at: 104, side: "top", color: P.blue },
    ]}
  />
);

const Scene06Production: React.FC = () => (
  <StepScene
    num="05"
    title="视频合成"
    note="字幕烧录 · 动画叠加 · 渲染"
    clip={SCENE_CLIPS.production}
    dur={72}
    scrollFrom={64}
    scrollTo={78}
    scrollAt={[0, 72]}
    zoomFrom={1}
    zoomTo={1.025}
    robot="working"
    bubble={"拼接、字幕、动画…\n一条流水线！"}
    bubbleAt={4}
    bubbleW={340}
    bubbleFont={27}
    tutorial={{
      title: "一键合成，实时看进度",
      steps: [
        { text: "核对字幕烧录与动画叠加选项", at: 2 },
        { text: "点「开始制作渲染」", at: 16 },
        { text: "右侧 6 步进度全部变绿即完成", at: 34 },
      ],
    }}
    chip={{ t: "成片已归档 final.mp4", at: 36, accent: P.green }}
  />
);

const Scene06: React.FC = () => {
  const SPLIT = 168; // 5.6s
  return (
    <AbsoluteFill style={{ fontFamily: FONT, overflow: "hidden" }}>
      <Sequence durationInFrames={SPLIT}>
        <Scene06Motion />
      </Sequence>
      <Sequence from={SPLIT} durationInFrames={240 - SPLIT}>
        <Scene06Production />
      </Sequence>
    </AbsoluteFill>
  );
};

/* --------------------------- Scene 07 音频 + 交付 --------------------------- */

const Scene07Audio: React.FC = () => (
  <StepScene
    num="06"
    title="音频控制"
    note="原声 · 背景音乐 · 配音 · 音效"
    clip={SCENE_CLIPS.audio}
    dur={117}
    scrollFrom={64}
    scrollTo={110}
    scrollAt={[36, 100]}
    zoomFrom={1}
    zoomTo={1.05}
    robot="proud"
    bubble={"原声 / 配乐 / 音效\n你说了算"}
    bubbleAt={10}
    bubbleW={310}
    bubbleFont={27}
    tutorial={{
      title: "声音自己掌控，混音先试听",
      steps: [
        { text: "勾选需要的轨道，或点「导入音频」", at: 4 },
        { text: "调音量、起始时间、淡入淡出", at: 34 },
        { text: "点「生成混音预览」试听并导出", at: 68 },
      ],
    }}
    callouts={[
      { rx: 980, ry: 229, label: "① 生成混音预览", at: 22, side: "left" },
      { rx: 500, ry: 751, label: "② 试听混音，再导出独立音轨", at: 62, side: "top", color: P.green },
    ]}
    chip={{ t: "启用 2 条音轨 · 独立 WAV", at: 56, accent: P.blue }}
  />
);

const Scene07Delivery: React.FC = () => (
  <StepScene
    num="07"
    title="最终交付"
    note="预览 · 规格 · 一键打包下载"
    clip={SCENE_CLIPS.delivery}
    dur={123}
    scrollFrom={0}
    scrollTo={250}
    scrollAt={[46, 76]}
    zoomFrom={1}
    zoomTo={1.04}
    hideAt={58}
    robot="happy"
    bubble={"字幕、音轨、工程文件\n全打包！"}
    bubbleAt={6}
    bubbleW={300}
    bubbleFont={24}
    tutorial={{
      title: "确认成片，一键交付全部文件",
      steps: [
        { text: "核对分辨率、时长、字幕与音轨", at: 2 },
        { text: "点「重新交付」重新打包", at: 32 },
        { text: "下载成片 / 字幕 / 音轨 / 工程文件", at: 64 },
      ],
    }}
    callouts={[{ rx: 750, ry: 228, label: "① 一键重新交付", at: 6, to: 46, side: "bottom", color: P.orange }]}
    chip={{ t: "deliver · 10 个文件已打包", at: 78, accent: P.green }}
  />
);

const Confetti: React.FC<{ f: number; start: number; originX?: number; originY?: number; count?: number }> = ({
  f,
  start,
  originX = 540,
  originY = 760,
  count = 26,
}) => {
  if (f < start || f > start + 52) return null;
  const p = (f - start) / 52;
  const colors = [P.orange, P.blue, P.green, "#FFC24B", "#7FB0FF", "#FFB27A"];
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const seed = (i * 9301 + 49297) % 233280;
        const r1 = seed / 233280;
        const r2 = ((i * 4177 + 12345) % 9973) / 9973;
        const angle = -Math.PI / 2 + (r1 - 0.5) * 2.4;
        const speed = 480 + r2 * 480;
        const x = originX + Math.cos(angle) * speed * p;
        const y = originY + Math.sin(angle) * speed * p + 720 * p * p;
        const rot = r1 * 720 * p;
        const w = 13 + r2 * 14;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: w,
              height: w * 0.5,
              background: colors[i % colors.length],
              borderRadius: 3,
              transform: `rotate(${rot}deg)`,
              opacity: 1 - Math.pow(p, 2.2),
              zIndex: 66,
            }}
          />
        );
      })}
    </>
  );
};

const Scene07DeliveryHalf: React.FC = () => {
  const g = useCurrentFrame();
  return (
    <>
      <Scene07Delivery />
      <Confetti f={g} start={26} originX={560} originY={760} />
    </>
  );
};

const Scene07: React.FC = () => {
  const SPLIT = 117; // 3.9s
  return (
    <AbsoluteFill style={{ fontFamily: FONT, overflow: "hidden" }}>
      <Sequence durationInFrames={SPLIT}>
        <Scene07Audio />
      </Sequence>
      <Sequence from={SPLIT} durationInFrames={240 - SPLIT}>
        <Scene07DeliveryHalf />
      </Sequence>
    </AbsoluteFill>
  );
};

/* ------------------------------ Scene 08 下班 ------------------------------ */

const Scene08: React.FC = () => {
  const f = useCurrentFrame();
  const cardP = pop(f, 24, 11, 200);
  const stretch = interpolate(f, [10, 34, 58], [0, 1, 0], CLAMP);
  const badgeOff = interpolate(f, [84, 102], [0, 1], CLAMP);
  const bubbleP = pop(f, 112, 12, 200);
  return (
    <AbsoluteFill style={{ fontFamily: FONT, overflow: "hidden" }}>
      <Backdrop f={f} variant="warm" />
      {/* warm sun */}
      <div style={{ position: "absolute", right: -120, top: 520, width: 520, height: 520, borderRadius: "50%", background: "radial-gradient(closest-side, rgba(255,168,92,0.42), rgba(255,168,92,0.12) 55%, rgba(255,168,92,0))" }} />
      {/* soft bokeh */}
      {[
        { x: 170, y: 640, r: 18, d: 0.6 },
        { x: 900, y: 560, r: 24, d: 1.1 },
        { x: 780, y: 1020, r: 14, d: 1.7 },
        { x: 250, y: 500, r: 10, d: 2.3 },
        { x: 940, y: 1180, r: 26, d: 0.9 },
        { x: 110, y: 1090, r: 16, d: 1.4 },
      ].map((b, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: b.x,
            top: b.y + Math.sin(f * 0.05 + b.d * 3) * 16,
            width: b.r * 2,
            height: b.r * 2,
            borderRadius: "50%",
            background: i % 2 ? "rgba(255,178,110,0.42)" : "rgba(120,166,255,0.32)",
            opacity: 0.5 + 0.25 * Math.sin(f * 0.08 + i),
          }}
        />
      ))}
      {/* floor */}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 700, background: "linear-gradient(180deg, rgba(255,244,232,0) 0%, rgba(236,243,252,0.9) 48%, #E6EEFA 100%)" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 1322, height: 3, background: "linear-gradient(90deg, rgba(57,120,246,0), rgba(57,120,246,0.18), rgba(57,120,246,0))" }} />

      {/* clock chip */}
      <div style={{ position: "absolute", left: 44, top: 58, display: "flex", alignItems: "center", gap: 10, padding: "9px 18px", borderRadius: 999, background: "#FFFFFF", border: "1.5px solid #DCE6F4", boxShadow: "0 8px 22px rgba(23,32,51,0.08)", zIndex: 50, opacity: Math.min(1, cardP * 1.6), transform: `translateY(${(1 - cardP) * -20}px)` }}>
        <span style={{ width: 10, height: 10, borderRadius: 5, background: P.green }} />
        <span style={{ fontSize: 23, fontWeight: 800, color: P.ink, fontFamily: "Consolas, 'Microsoft YaHei', monospace" }}>18:00 · 准时下班</span>
      </div>

      {/* task complete card */}
      <div
        style={{
          position: "absolute",
          left: 110,
          top: 150,
          width: 860,
          height: 188,
          borderRadius: 32,
          background: "#FFFFFF",
          border: "1.5px solid #DCE6F4",
          boxShadow: "0 26px 58px rgba(23,32,51,0.13)",
          display: "flex",
          alignItems: "center",
          gap: 22,
          padding: "0 30px",
          boxSizing: "border-box",
          zIndex: 50,
          opacity: Math.min(1, cardP * 1.8),
          transform: `translateY(${(1 - cardP) * -64}px) scale(${0.86 + 0.14 * cardP})`,
        }}
      >
        <div style={{ width: 90, height: 90, borderRadius: 45, background: P.green, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 12px 26px rgba(22,167,121,0.32)", flexShrink: 0 }}>
          <svg width="44" height="44" viewBox="0 0 46 46"><path d="M10 24 L19 33 L36 14" fill="none" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 5, minWidth: 0 }}>
          <div style={{ fontSize: 54, fontWeight: 900, color: P.ink, lineHeight: 1.05, whiteSpace: "nowrap" }}>任务完成</div>
          <div style={{ fontSize: 26, fontWeight: 700, color: P.sub, whiteSpace: "nowrap" }}>成片与交付文件已打包</div>
        </div>
        <div style={{ marginLeft: "auto", padding: "8px 16px", borderRadius: 13, background: "#E7F8F2", border: "1.5px solid #BFE9DA", color: "#0F8A64", fontSize: 25, fontWeight: 900, fontFamily: "Consolas, monospace", whiteSpace: "nowrap", flexShrink: 0 }}>7 / 7</div>
      </div>

      {/* robot */}
      <div
        style={{
          position: "absolute",
          left: 300,
          top: 672,
          width: 480,
          height: 600,
          zIndex: 30,
          transform: `scale(${1 - stretch * 0.03}, ${1 + stretch * 0.07}) translateY(${-stretch * 10}px)`,
          transformOrigin: "50% 92%",
          filter: "drop-shadow(0 26px 26px rgba(23,32,51,0.16))",
        }}
      >
        <Robot expr="happy" frame={f} width={480} height={600} badgeOff={badgeOff} />
      </div>

      {/* badge removal sparkles */}
      {f >= 84 && f < 118 && (
        <>
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const a = (i / 6) * Math.PI * 2 + 0.4;
            const p = interpolate(f, [84, 104], [0, 1], CLAMP);
            return (
              <Sparkle
                key={i}
                x={636 + Math.cos(a) * 135 * p}
                y={1060 + Math.sin(a) * 112 * p - 20}
                size={i % 2 ? 34 : 24}
                color={i % 2 ? "#FFC24B" : P.orange}
                opacity={interpolate(f, [84, 90, 116], [0, 1, 0], CLAMP)}
                rot={i * 30}
              />
            );
          })}
        </>
      )}

      {/* floating file chips */}
      {[
        { t: "final.mp4 ✓", x: 44, y: 640, at: 34, c: P.blue, rot: -4 },
        { t: "subtitle.srt ✓", x: 790, y: 660, at: 42, c: P.green, rot: 4 },
        { t: "audio_mix.wav ✓", x: 60, y: 1080, at: 50, c: P.orange, rot: 3 },
        { t: "project.json ✓", x: 766, y: 1096, at: 58, c: P.blue, rot: -3 },
      ].map((c, i) => {
        const sp = pop(f, c.at, 12, 200);
        return (
          <div key={i} style={{ position: "absolute", left: c.x, top: c.y + Math.sin((f + i * 20) * 0.08) * 5, zIndex: 38, display: "flex", alignItems: "center", gap: 8, padding: "8px 15px", borderRadius: 13, background: "rgba(255,255,255,0.96)", border: "1.5px solid #DCE6F4", boxShadow: "0 8px 20px rgba(23,32,51,0.10)", fontSize: 21, fontWeight: 800, color: P.ink, fontFamily: "Consolas, 'Microsoft YaHei', monospace", whiteSpace: "nowrap", opacity: Math.min(1, sp * 1.7), transform: `rotate(${c.rot}deg) scale(${0.8 + 0.2 * sp})` }}>
            <span style={{ width: 9, height: 9, borderRadius: 5, background: c.c }} />
            {c.t}
          </div>
        );
      })}

      {f >= 112 && (
        <div style={{ position: "absolute", left: 620, top: 596, width: 400, zIndex: 58, opacity: Math.min(1, bubbleP * 1.8), transform: `scale(${0.8 + 0.2 * bubbleP})`, transformOrigin: "0% 100%" }}>
          <div style={{ position: "relative", background: "#FFFDF8", border: `3.5px solid ${P.orange}`, borderRadius: 24, padding: "14px 22px", fontSize: 36, fontWeight: 900, color: P.ink, textAlign: "center", boxShadow: "0 16px 34px rgba(23,32,51,0.16)" }}>
            终于下班啦～
            <div style={{ position: "absolute", left: 40, bottom: -14, width: 22, height: 22, background: "#FFFDF8", borderLeft: `3.5px solid ${P.orange}`, borderBottom: `3.5px solid ${P.orange}`, transform: "rotate(-45deg)" }} />
          </div>
        </div>
      )}
      <Confetti f={f} start={112} originX={520} originY={720} count={22} />
      {f >= 24 && f < 60 && (
        <>
          <Sparkle x={900} y={136} size={34} opacity={interpolate(f, [24, 30, 58], [0, 1, 0], CLAMP)} rot={f * 3} />
          <Sparkle x={128} y={330} size={26} color={P.green} opacity={interpolate(f, [26, 32, 58], [0, 1, 0], CLAMP)} rot={-f * 2} />
        </>
      )}
      <SceneEnter f={f} color="#FFE7D2" />
    </AbsoluteFill>
  );
};

/* ---------------------------- Scene 09 反转 + 结尾 ---------------------------- */

const FLIGHTS = [
  { n: 1, ex: 56, ey: 960, rot: -11, s: 2, dir: 0 },
  { n: 2, ex: 72, ey: 1150, rot: 7, s: 8, dir: 1 },
  { n: 3, ex: 196, ey: 1076, rot: -4, s: 14, dir: 0 },
  { n: 4, ex: 866, ey: 958, rot: 9, s: 20, dir: 1 },
  { n: 5, ex: 848, ey: 1142, rot: -6, s: 26, dir: 1 },
  { n: 6, ex: 724, ey: 1084, rot: 4, s: 32, dir: 0 },
  { n: 7, ex: 130, ey: 890, rot: 12, s: 44, dir: 1 },
  { n: 8, ex: 786, ey: 892, rot: -11, s: 52, dir: 0 },
  { n: 9, ex: 228, ey: 1210, rot: -3, s: 60, dir: 1 },
  { n: 10, ex: 686, ey: 1208, rot: 7, s: 68, dir: 0 },
];

const Scene09Work: React.FC = () => {
  const f = useCurrentFrame();
  const noteP = pop(f, 0, 10, 210);
  let expr: RobotExpr = "happy";
  let boot = 0;
  let badge = true;
  let cards = false;
  if (f >= 10 && f < 13) expr = "confused";
  if (f >= 13 && f < 34) expr = "petrified";
  if (f >= 34 && f < 54) {
    expr = "reboot";
    boot = interpolate(f, [34, 52], [0, 1], CLAMP);
    badge = false;
  }
  if (f >= 54) {
    expr = "resigned";
    cards = true;
  }
  const petrifyJiggle = f >= 13 && f < 25 ? Math.sin(f * 2.6) * (1 - (f - 13) / 12) * 5 : 0;
  const noteWiggle = f < 54 ? Math.sin(f * 0.22) * 1.8 * Math.max(0, 1 - f / 60) : 0;
  const scanFlash = f < 5 ? 0.5 * (1 - f / 5) : 0;

  return (
    <AbsoluteFill style={{ fontFamily: FONT, overflow: "hidden" }}>
      <Backdrop f={f + 60} variant="cool" />
      {/* office cool light */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 1320, height: 3, background: "linear-gradient(90deg, rgba(57,120,246,0), rgba(57,120,246,0.18), rgba(57,120,246,0))" }} />

      {/* incoming photos */}
      {FLIGHTS.map((ph, i) => {
        if (f < ph.s) return null;
        const raw = (f - ph.s) / 24;
        const p = Math.min(1, raw);
        const e = 1 - Math.pow(1 - p, 3);
        const sx = ph.dir === 0 ? 1220 : -180;
        const sy = ph.dir === 0 ? 220 + i * 42 : 260 + i * 46;
        const x = sx + (ph.ex - sx) * e;
        const y = sy + (ph.ey - sy) * e + (1 - e) * -110 * Math.sin(p * Math.PI);
        const rot = ph.rot + (1 - e) * (ph.dir === 0 ? 46 : -46);
        const settle = p >= 1 ? Math.sin((f + i * 17) * 0.06) * 0.8 : 0;
        const img = `photos/p${((ph.n - 1) % 8) + 1}.jpg`;
        return (
          <div key={i} style={{ position: "absolute", left: x, top: y, width: 152, height: 202, zIndex: 10 + i, borderRadius: 13, background: "#FFFFFF", padding: 7, boxSizing: "border-box", boxShadow: "0 16px 32px rgba(23,32,51,0.18)", transform: `rotate(${rot + settle}deg) scale(${0.7 + 0.3 * e})` }}>
            <img src={staticFile(img)} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 7, display: "block" }} />
          </div>
        );
      })}

      {/* robot */}
      <div style={{ position: "absolute", left: 300, top: 730, width: 480, height: 600, zIndex: 30, transform: `translateX(${petrifyJiggle}px)`, filter: "drop-shadow(0 24px 24px rgba(23,32,51,0.16))" }}>
        <Robot expr={expr} frame={f} width={480} height={600} boot={boot} badge={badge} cards={cards} />
      </div>

      {/* petrify dust puffs */}
      {f >= 13 && f < 38 && (
        <>
          {[0, 1, 2, 3, 4].map((i) => {
            const p = interpolate(f, [13, 34], [0, 1], CLAMP);
            const a = -Math.PI / 2 + (i - 2) * 0.5;
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: 540 + Math.cos(a) * (90 + 150 * p),
                  top: 960 + Math.sin(a) * (70 + 90 * p),
                  width: 28 + 16 * p,
                  height: 28 + 16 * p,
                  borderRadius: "50%",
                  background: "#A7A49C",
                  opacity: 0.42 * (1 - p),
                  zIndex: 35,
                }}
              />
            );
          })}
        </>
      )}

      {/* reboot glow */}
      {f >= 34 && f < 58 && (
        <div
          style={{
            position: "absolute",
            left: 250,
            top: 690,
            width: 580,
            height: 680,
            borderRadius: "50%",
            background: `radial-gradient(closest-side, rgba(255,138,61,${0.26 * (1 - Math.abs((f - 45) / 15))}), rgba(255,138,61,0))`,
            zIndex: 29,
          }}
        />
      )}

      {/* notification */}
      <div
        style={{
          position: "absolute",
          left: 110,
          top: 112,
          width: 860,
          borderRadius: 30,
          background: "#FFFFFF",
          border: `3px solid ${P.orange}`,
          boxShadow: "0 24px 54px rgba(23,32,51,0.14), 0 0 0 8px rgba(255,138,61,0.10)",
          display: "flex",
          alignItems: "center",
          gap: 20,
          padding: "22px 26px",
          boxSizing: "border-box",
          zIndex: 60,
          opacity: Math.min(1, noteP * 2),
          transform: `translateY(${(1 - noteP) * -150}px) rotate(${noteWiggle}deg) scale(${0.86 + 0.14 * noteP})`,
          transformOrigin: "50% 0%",
        }}
      >
        <div style={{ width: 76, height: 76, borderRadius: 22, background: P.orange, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, boxShadow: "0 10px 22px rgba(255,138,61,0.35)" }}>
          <svg width="40" height="40" viewBox="0 0 42 42">
            <path d="M21 6 C13 6 8 12 8 19 L8 27 L4 32 L38 32 L34 27 L34 19 C34 12 29 6 21 6 Z" fill="#FFFFFF" />
            <circle cx="21" cy="36" r="4" fill="#FFFFFF" />
            <rect x="19" y="11" width="4" height="11" rx="2" fill={P.orange} />
            <circle cx="21" cy="26" r="2.4" fill={P.orange} />
          </svg>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 5, minWidth: 0 }}>
          <div style={{ fontSize: 23, fontWeight: 800, color: P.orangeDeep, letterSpacing: 1 }}>工作台新消息 · 刚刚</div>
          <div style={{ fontSize: 42, fontWeight: 900, color: P.ink, lineHeight: 1.15, whiteSpace: "nowrap" }}>用户又导入了一批照片！</div>
        </div>
      </div>

      {/* label chip */}
      <div style={{ position: "absolute", left: 366, top: 1346, zIndex: 50, padding: "7px 18px", borderRadius: 999, background: "rgba(255,255,255,0.94)", border: "1.5px solid #D6E2F3", fontSize: 22, fontWeight: 800, color: P.sub, boxShadow: "0 8px 18px rgba(23,32,51,0.07)" }}>
        小剪 · {f >= 54 ? "认命中，继续加班" : f >= 34 ? "重启中…" : f >= 13 ? "已石化" : "刚准备下班"}
      </div>

      {f >= 112 && (
        <div style={{ position: "absolute", left: 610, top: 650, width: 300, zIndex: 58, opacity: Math.min(1, pop(f, 112, 12, 200) * 1.8), transform: `scale(${0.82 + 0.18 * pop(f, 112, 12, 200)})`, transformOrigin: "10% 100%" }}>
          <div style={{ position: "relative", background: "#FFFDF8", border: `3.5px solid ${P.orange}`, borderRadius: 22, padding: "13px 22px", fontSize: 34, fontWeight: 900, color: P.ink, textAlign: "center", boxShadow: "0 14px 30px rgba(23,32,51,0.14)" }}>
            第 1 张……
            <div style={{ position: "absolute", left: 34, bottom: -14, width: 22, height: 22, background: "#FFFDF8", borderLeft: `3.5px solid ${P.orange}`, borderBottom: `3.5px solid ${P.orange}`, transform: "rotate(-45deg)" }} />
          </div>
        </div>
      )}
      {scanFlash > 0 && <AbsoluteFill style={{ background: "#FFFFFF", opacity: scanFlash, zIndex: 95, pointerEvents: "none" }} />}
    </AbsoluteFill>
  );
};

const Scene09Closing: React.FC<{ data: MixData }> = ({ data }) => {
  const g = useCurrentFrame();
  const pillIn = (delay: number, damping = 13) => {
    const p = pop(g, delay, damping, 190);
    return { opacity: Math.min(1, p * 1.8), transform: `translateY(${(1 - p) * 26}px) scale(${0.86 + 0.14 * p})` };
  };
  const f1 = data.formula[0] || "一个人";
  const f2 = data.formula[1] || "AI";
  const f3 = data.formula[2] || "一套工作流";
  const f4 = data.formula[3] || "一个视频创作工作室";
  const f4a = f4.slice(0, 2);
  const f4b = f4.slice(2);
  const entryMain = data.entry.url ? data.entry.url : `${data.entry.label} · ${data.entry.note}`;
  const entryTop = data.entry.url ? "工作台访问入口" : "想看真实操作演示？";
  const entryP = pop(g, 36, 12, 200);
  const robotP = pop(g, 24, 13, 180);
  const bubbleP = pop(g, 30, 12, 200);

  const pillStyle: React.CSSProperties = {
    padding: "12px 24px",
    borderRadius: 24,
    background: "#FFFFFF",
    border: "2px solid #D6E2F4",
    color: P.ink,
    fontSize: 44,
    fontWeight: 900,
    fontFamily: FONT,
    lineHeight: 1.1,
    boxShadow: "0 12px 26px rgba(23,32,51,0.08)",
  };

  return (
    <AbsoluteFill style={{ fontFamily: FONT, overflow: "hidden" }}>
      <Backdrop f={g + 120} variant="blue" />
      {/* decorative rings */}
      <div style={{ position: "absolute", right: -180, top: -160, width: 560, height: 560, borderRadius: "50%", border: "2px solid rgba(57,120,246,0.16)" }} />
      <div style={{ position: "absolute", right: -90, top: -70, width: 380, height: 380, borderRadius: "50%", border: "2px solid rgba(57,120,246,0.10)" }} />

      <div style={{ position: "absolute", top: 84, width: "100%", display: "flex", justifyContent: "center", ...pillIn(0, 14) }}>
        <div style={{ display: "flex", alignItems: "center", gap: 11, padding: "10px 24px", borderRadius: 999, background: "#FFFFFF", border: "2px solid #D6E2F4", color: P.blueDark, fontSize: 26, fontWeight: 800, letterSpacing: 1.5, boxShadow: "0 8px 20px rgba(23,32,51,0.07)" }}>
          <span style={{ width: 12, height: 12, borderRadius: 6, background: P.blue, display: "inline-block" }} />
          AI 视频创作工作台 · 实操教程
        </div>
      </div>

      {/* formula row 1 */}
      <div style={{ position: "absolute", top: 196, left: 0, right: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 14 }}>
        <div style={{ ...pillStyle, ...pillIn(2) }}>{f1}</div>
        <div style={{ fontSize: 44, fontWeight: 900, color: P.blue, ...pillIn(6) }}>+</div>
        <div style={{ ...pillStyle, background: P.blue, border: `2px solid ${P.blue}`, color: "#FFFFFF", boxShadow: "0 16px 36px rgba(57,120,246,0.34)", ...pillIn(5) }}>{f2}</div>
        <div style={{ fontSize: 44, fontWeight: 900, color: P.blue, ...pillIn(9) }}>+</div>
        <div style={{ ...pillStyle, ...pillIn(8) }}>{f3}</div>
      </div>

      <div style={{ position: "absolute", top: 296, width: "100%", textAlign: "center", fontSize: 64, fontWeight: 900, color: P.orange, lineHeight: 1, ...pillIn(13) }}>=</div>

      <div style={{ position: "absolute", top: 388, width: "100%", textAlign: "center", ...pillIn(17) }}>
        <div style={{ display: "inline-block", position: "relative", fontSize: 84, fontWeight: 900, color: P.ink, letterSpacing: 1, lineHeight: 1.15 }}>
          {f4a}
          <span style={{ color: P.blue }}>{f4b}</span>
          <div style={{ position: "absolute", left: 190, right: 20, bottom: 2, height: 12, borderRadius: 6, background: "linear-gradient(90deg, rgba(255,138,61,0), rgba(255,138,61,0.65), rgba(255,138,61,0))", transform: `scaleX(${pop(g, 21, 14, 160)})` }} />
        </div>
      </div>

      {/* workflow chips */}
      <div style={{ position: "absolute", top: 540, width: "100%", display: "flex", justifyContent: "center", gap: 12 }}>
        {[
          { t: "AI 负责理解与规划", c: P.orange, d: 24 },
          { t: "本地工具负责执行", c: P.blue, d: 28 },
          { t: "你负责目标与审核", c: P.green, d: 32 },
        ].map((c) => (
          <div key={c.t} style={{ display: "flex", alignItems: "center", gap: 9, padding: "11px 17px", borderRadius: 16, background: "rgba(255,255,255,0.94)", border: "1.5px solid #DCE6F4", color: "#2C3B54", fontSize: 23, fontWeight: 800, boxShadow: "0 6px 16px rgba(23,32,51,0.06)", ...pillIn(c.d, 14) }}>
            <span style={{ width: 10, height: 10, borderRadius: 5, background: c.c, display: "inline-block", flexShrink: 0 }} />
            {c.t}
          </div>
        ))}
      </div>

      {/* tired robot with the first photo */}
      <div style={{ position: "absolute", left: 786, top: 668, width: 250, height: 312, zIndex: 40, opacity: Math.min(1, robotP * 1.8), transform: `translateY(${(1 - robotP) * 30 + Math.sin(g * 0.1) * 3}px)`, filter: "drop-shadow(0 18px 18px rgba(23,32,51,0.14))" }}>
        <Robot expr="resigned" frame={g} width={250} height={312} cards />
      </div>
      {g >= 28 && (
        <div style={{ position: "absolute", left: 386, top: 720, width: 380, zIndex: 45, opacity: Math.min(1, bubbleP * 1.8), transform: `scale(${0.85 + 0.15 * bubbleP})`, transformOrigin: "100% 60%" }}>
          <div style={{ position: "relative", background: "#FFFDF8", border: `3.5px solid ${P.orange}`, borderRadius: 22, padding: "13px 22px", fontSize: 32, fontWeight: 900, color: P.ink, textAlign: "center", boxShadow: "0 14px 30px rgba(23,32,51,0.13)" }}>
            第 1 张……
            <div style={{ position: "absolute", right: -14, top: 34, width: 22, height: 22, background: "#FFFDF8", borderRight: `3.5px solid ${P.orange}`, borderTop: `3.5px solid ${P.orange}`, transform: "rotate(45deg)" }} />
          </div>
        </div>
      )}

      {/* entry card */}
      {g >= 36 && (
        <div
          style={{
            position: "absolute",
            left: 64,
            top: 1084,
            width: 952,
            height: 172,
            boxSizing: "border-box",
            borderRadius: 28,
            background: "linear-gradient(135deg, #FFF7EF 0%, #FFFFFF 62%, #F2F7FF 100%)",
            border: `3px solid ${P.orange}`,
            boxShadow: "0 20px 46px rgba(23,32,51,0.12), 0 0 0 8px rgba(255,138,61,0.08)",
            display: "flex",
            alignItems: "center",
            gap: 22,
            padding: "0 30px",
            zIndex: 70,
            opacity: Math.min(1, entryP * 1.8),
            transform: `scale(${0.88 + 0.12 * entryP})`,
          }}
        >
          <div style={{ width: 84, height: 84, borderRadius: 25, background: P.orange, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, boxShadow: "0 10px 24px rgba(255,138,61,0.36)" }}>
            <svg width="30" height="32" viewBox="0 0 32 34"><polygon points="4,3 29,17 4,31" fill="#FFFFFF" /></svg>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: 24, fontWeight: 800, color: P.orangeDeep, letterSpacing: 1.5 }}>{entryTop}</div>
            <div style={{ fontSize: data.entry.url ? 34 : 46, fontWeight: 900, color: P.ink, lineHeight: 1.15, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{entryMain}</div>
          </div>
          <div style={{ fontSize: 48, color: P.orange, fontWeight: 900, flexShrink: 0 }}>→</div>
        </div>
      )}

      {/* summary strip */}
      {g >= 42 && (
        <div style={{ position: "absolute", top: 1288, width: "100%", display: "flex", justifyContent: "center", ...pillIn(42, 14) }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 20px", borderRadius: 999, background: "rgba(255,255,255,0.9)", border: "1.5px solid #DCE6F4", fontSize: 22, fontWeight: 800, color: P.sub }}>
            <span style={{ width: 9, height: 9, borderRadius: 5, background: P.green }} />
            7 步工作流 · 全部真实工作台跑通
          </div>
        </div>
      )}

      {g >= 44 && g < 80 && (
        <>
          <Sparkle x={140} y={372} size={32} opacity={interpolate(g, [44, 51, 78], [0, 1, 0], CLAMP)} rot={g * 4} />
          <Sparkle x={936} y={480} size={26} color={P.blue} opacity={interpolate(g, [46, 53, 80], [0, 1, 0], CLAMP)} rot={-g * 3} />
          <Sparkle x={926} y={214} size={22} color={P.orange} opacity={interpolate(g, [48, 55, 82], [0, 1, 0], CLAMP)} rot={g * 3} />
        </>
      )}
    </AbsoluteFill>
  );
};

const Scene09: React.FC<{ data: MixData }> = ({ data }) => {
  const f = useCurrentFrame();
  const CLOSE = 144; // 60.8s − 56s = 4.8s → local frame 144
  return (
    <AbsoluteFill style={{ fontFamily: FONT, overflow: "hidden", background: P.bg }}>
      <Sequence durationInFrames={CLOSE}>
        <Scene09Work />
      </Sequence>
      <Sequence from={CLOSE} durationInFrames={240 - CLOSE}>
        <Scene09Closing data={data} />
      </Sequence>
      {/* blue-white wipe into closing formula */}
      {f >= CLOSE - 4 && f < CLOSE + 12 && (
        <AbsoluteFill
          style={{
            background: "linear-gradient(120deg, #FFFFFF 0%, #DCE9FF 45%, #FFE9D6 100%)",
            opacity: interpolate(f, [CLOSE - 4, CLOSE, CLOSE + 11], [0, 0.96, 0], CLAMP),
            zIndex: 96,
            pointerEvents: "none",
          }}
        />
      )}
    </AbsoluteFill>
  );
};

/* -------------------------------- Subtitles -------------------------------- */

const SubtitleLayer: React.FC<{ cues: SubtitleCue[] }> = ({ cues }) => {
  const frame = useCurrentFrame();
  const sec = frame / 30;
  const cue = cues.find((c) => sec >= c.start && sec < c.end);
  if (!cue) return null;
  const startF = Math.round(cue.start * 30);
  const p = pop(frame, startF, 13, 230);
  const long = cue.text.length > 13;
  const accent = cue.accent;
  let content: React.ReactNode = cue.text;
  if (accent && cue.text.includes(accent)) {
    const idx = cue.text.indexOf(accent);
    content = (
      <>
        {cue.text.slice(0, idx)}
        <span style={{ color: "#FFB27A" }}>{accent}</span>
        {cue.text.slice(idx + accent.length)}
      </>
    );
  }
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 1472,
        display: "flex",
        justifyContent: "center",
        zIndex: 100,
        pointerEvents: "none",
        opacity: Math.min(1, p * 2),
        transform: `scale(${0.88 + 0.12 * p})`,
      }}
    >
      <div
        style={{
          maxWidth: 1006,
          padding: "15px 30px",
          borderRadius: 24,
          background: "rgba(23,32,51,0.94)",
          border: "2px solid rgba(255,255,255,0.14)",
          boxShadow: "0 16px 38px rgba(23,32,51,0.28)",
          color: "#FFFFFF",
          fontSize: long ? 49 : 55,
          fontWeight: 900,
          fontFamily: FONT,
          letterSpacing: 1,
          lineHeight: 1.2,
          textAlign: "center",
          whiteSpace: "nowrap",
        }}
      >
        {content}
      </div>
    </div>
  );
};

/* ---------------------------------- Promo ---------------------------------- */

export const Promo: React.FC<{ promo?: Partial<PromoData> }> = ({ promo }) => {
  const data = mergeData(promo);
  const { durationInFrames } = useVideoConfig();
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ width: 1080, height: 1920, background: P.bg, fontFamily: FONT, overflow: "hidden" }}>
      <Sequence from={0} durationInFrames={T(5)}>
        <Scene01 />
      </Sequence>
      <Sequence from={T(5)} durationInFrames={T(6)}>
        <Scene02 />
      </Sequence>
      <Sequence from={T(11)} durationInFrames={T(7)}>
        <Scene03 />
      </Sequence>
      <Sequence from={T(18)} durationInFrames={T(7)}>
        <Scene04 />
      </Sequence>
      <Sequence from={T(25)} durationInFrames={T(8)}>
        <Scene05 />
      </Sequence>
      <Sequence from={T(33)} durationInFrames={T(8)}>
        <Scene06 />
      </Sequence>
      <Sequence from={T(41)} durationInFrames={T(8)}>
        <Scene07 />
      </Sequence>
      <Sequence from={T(49)} durationInFrames={T(7)}>
        <Scene08 />
      </Sequence>
      <Sequence from={T(56)} durationInFrames={durationInFrames - T(56)}>
        <Scene09 data={data} />
      </Sequence>
      <SubtitleLayer cues={data.subtitleCues} />
      {/* 全片进度条 */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 8, background: "rgba(57,120,246,0.10)", zIndex: 110 }}>
        <div style={{ width: `${Math.min(100, (frame / durationInFrames) * 100)}%`, height: "100%", background: `linear-gradient(90deg, ${P.blue}, #6EA0FF)`, borderTopRightRadius: 4, borderBottomRightRadius: 4 }} />
      </div>
    </AbsoluteFill>
  );
};

export default Promo;