import React from "react";
import { AbsoluteFill, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { FPS, PIP_W, PIP_H, STEPS, TUTORIAL_LINES, VIEW_W, VIEW_H, type TutorialLine } from "./tutorial-data";

const INK = "#172033";
const MUTED = "#8490A3";
const BLUE = "#3978F6";
const BG = "#F5F7FB";
const BORDER = "#E6EBF2";

const FONT = '"Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif';

// 把「」里的界面名称标成品牌蓝，其余保持深色
function CaptionText({ text, size, color }: { text: string; size: number; color?: string }) {
  const parts = text.split(/(「[^」]+」)/g).filter(Boolean);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith("「") ? (
          <span key={i} style={{ color: BLUE, fontWeight: 700, whiteSpace: "nowrap" }}>
            {p}
          </span>
        ) : (
          <span key={i} style={{ color: color || INK }}>
            {p}
          </span>
        )
      )}
    </>
  );
}

function StepList({ stepIndex, top }: { stepIndex: number; top: number }) {
  return (
    <div style={{ position: "absolute", left: 64, top, display: "flex", flexDirection: "column", gap: 10 }}>
      {STEPS.map((name, i) => {
        const state = i < stepIndex ? "done" : i === stepIndex ? "now" : "todo";
        return (
          <div key={name} style={{ display: "flex", alignItems: "center", gap: 14, opacity: state === "todo" ? 0.55 : 1 }}>
            <div
              style={{
                width: 30,
                height: 30,
                borderRadius: 15,
                border: state === "now" ? `2px solid ${BLUE}` : "2px solid #C9D2E0",
                background: state === "now" ? BLUE : "transparent",
                color: "#fff",
                fontSize: 15,
                fontWeight: 700,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxSizing: "border-box",
              }}
            >
              {state === "done" ? "✓" : state === "now" ? "" : i + 1}
            </div>
            <div style={{ fontSize: 29, fontWeight: state === "now" ? 700 : 400, color: state === "now" ? BLUE : state === "done" ? INK : MUTED }}>{name}</div>
          </div>
        );
      })}
    </div>
  );
}

function Pip({ src }: { src?: string }) {
  const box: React.CSSProperties = {
    position: "absolute",
    left: 1080 - 48 - PIP_W,
    top: 1920 - 88 - PIP_H,
    width: PIP_W,
    height: PIP_H,
    borderRadius: 26,
    overflow: "hidden",
    border: "3px solid #ffffff",
    boxSizing: "border-box",
    boxShadow: "0 18px 44px rgba(23, 32, 51, 0.18)",
    background: "#E9EEF6",
  };
  if (!src) {
    return (
      <div style={{ ...box, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10 }}>
        <div style={{ width: 46, height: 56, borderRadius: 23, border: `3px solid #B7C3D6`, boxSizing: "border-box" }} />
        <div style={{ fontSize: 26, color: "#8490A3", fontFamily: FONT }}>你的出镜小窗</div>
      </div>
    );
  }
  return (
    <div style={box}>
      <OffthreadVideo src={src.startsWith("http") || src.startsWith("/") ? src : staticFile(src)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
    </div>
  );
}

function Screen({ line, frame }: { line: TutorialLine; frame: number }) {
  const cardW = 1032;
  const crop = line.crop ?? { x: 0, y: 0, w: VIEW_W, h: VIEW_H };
  const from = line.from ?? 0;
  const clip = line.clip ?? "";
  const cardH = Math.round((cardW * crop.h) / crop.w);
  const scale = cardW / crop.w;
  const durF = Math.round(line.dur * FPS);
  const fadeIn = interpolate(frame, [0, 6], [0, 1], { extrapolateRight: "clamp" });
  const zoomFrom = line.zoom?.[0] ?? 1;
  const zoomTo = line.zoom?.[1] ?? 1;
  const zoom = interpolate(frame, [0, durF], [zoomFrom, zoomTo]);
  const originX = line.focus ? ((line.focus.x + line.focus.w / 2 - crop.x) / crop.w) * 100 : 50;
  const originY = line.focus ? ((line.focus.y + line.focus.h / 2 - crop.y) / crop.h) * 100 : 50;
  const focusFrame = Math.round((line.focusAt ?? 0.5) * FPS);
  const pop = line.focus && frame >= focusFrame ? spring({ frame: frame - focusFrame, fps: FPS, config: { damping: 18, stiffness: 170, mass: 0.7 } }) : 0;
  const fx = line.focus ? (line.focus.x - crop.x) * scale : 0;
  const fy = line.focus ? (line.focus.y - crop.y) * scale : 0;
  const fw = line.focus ? line.focus.w * scale : 0;
  const fh = line.focus ? line.focus.h * scale : 0;
  return (
    <div
      style={{
        position: "absolute",
        left: 24,
        top: 164,
        width: cardW,
        height: cardH,
        borderRadius: 28,
        overflow: "hidden",
        border: `1px solid ${BORDER}`,
        boxSizing: "border-box",
        background: "#ffffff",
        opacity: fadeIn,
        boxShadow: "0 14px 40px rgba(23, 32, 51, 0.1)",
      }}
    >
      <div style={{ position: "absolute", left: 0, top: 0, width: cardW, height: cardH, transformOrigin: `${originX}% ${originY}%`, transform: `scale(${zoom})` }}>
        <OffthreadVideo
          src={staticFile(`tutorial/${clip}.mp4`)}
          startFrom={Math.round(from * FPS)}
          muted
          style={{ position: "absolute", left: -crop.x * scale, top: -crop.y * scale, width: VIEW_W * scale, height: VIEW_H * scale }}
        />
        {line.blur?.map((b) => (
          <div key={`${b.x}-${b.y}`} style={{ position: "absolute", left: (b.x - crop.x) * scale, top: (b.y - crop.y) * scale, width: b.w * scale, height: b.h * scale, overflow: "hidden" }}>
            <OffthreadVideo
              src={staticFile(`tutorial/${clip}.mp4`)}
              startFrom={Math.round(from * FPS)}
              muted
              style={{ position: "absolute", left: -(b.x) * scale, top: -(b.y) * scale, width: VIEW_W * scale, height: VIEW_H * scale, filter: "blur(18px)" }}
            />
          </div>
        ))}
      </div>
      {line.focus ? (
        <div
          style={{
            position: "absolute",
            left: fx - 8,
            top: fy - 8,
            width: fw + 16,
            height: fh + 16,
            borderRadius: 14,
            border: `4px solid ${BLUE}`,
            boxSizing: "border-box",
            boxShadow: "0 0 0 6px rgba(57, 120, 246, 0.22), 0 6px 18px rgba(57, 120, 246, 0.28)",
            opacity: Math.min(1, pop),
            transform: `scale(${0.82 + 0.18 * pop})`,
          }}
        />
      ) : null}
    </div>
  );
}

function Segment({ line, index, pipSrc }: { line: TutorialLine; index: number; pipSrc?: string }) {
  const frame = useCurrentFrame();
  const stepIndex = line.step;
  const cardH = Math.round((1032 * (line.crop?.h ?? VIEW_H)) / (line.crop?.w ?? VIEW_W));
  const capY = 164 + cardH + 54;
  const capIn = interpolate(frame, [4, 16], [0, 1], { extrapolateRight: "clamp" });
  const isLast = line.kind === "closing";
  const capLen = (line.caption || line.text).length;
  const capSize = capY < 760 ? (capLen <= 21 ? Math.min(58, Math.floor(924 / capLen)) : 58) : capLen <= 21 ? Math.min(50, Math.floor(924 / capLen)) : 50;
  const capLine = Math.round(capSize * 1.42);
  return (
    <AbsoluteFill style={{ background: BG, fontFamily: FONT }}>
      <div style={{ position: "absolute", left: 48, top: 62, display: "flex", alignItems: "center", gap: 14 }}>
        <div style={{ padding: "7px 18px", borderRadius: 999, background: "#EAF1FF", color: BLUE, fontSize: 26, fontWeight: 700 }}>第 {stepIndex + 1} 步</div>
        <div style={{ fontSize: 26, color: MUTED }}>{STEPS[stepIndex]}</div>
      </div>
      <div style={{ position: "absolute", right: 48, top: 72, fontSize: 26, color: MUTED, fontVariantNumeric: "tabular-nums" }}>
        {String(stepIndex + 1).padStart(2, "0")} / {String(STEPS.length).padStart(2, "0")}
      </div>
      <div style={{ position: "absolute", left: 48, right: 48, top: 126, height: 6, borderRadius: 3, background: "#E6EBF2" }}>
        <div style={{ width: `${((stepIndex + 1) / STEPS.length) * 100}%`, height: "100%", borderRadius: 3, background: BLUE }} />
      </div>

      <Screen line={line} frame={frame} />

      <div
        style={{
          position: "absolute",
          left: 48,
          top: capY,
          width: 984,
          fontSize: capSize,
          lineHeight: `${capLine}px`,
          fontWeight: 500,
          textAlign: "center",
          opacity: capIn,
          transform: `translateY(${(1 - capIn) * 14}px)`,
        }}
      >
        <CaptionText text={line.caption || line.text} size={capSize} />
      </div>

      {line.keys?.length ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: capY + capLine * Math.ceil((line.caption || line.text).length / 19) + 22, display: "flex", justifyContent: "center", gap: 12, opacity: capIn }}>
          {line.keys.map((k) => (
            <div key={k} style={{ padding: "8px 20px", borderRadius: 12, background: "#ffffff", border: `1.5px solid #C9D2E0`, borderBottomWidth: "4px", color: INK, fontSize: 30, fontWeight: 600 }}>{k}</div>
          ))}
        </div>
      ) : null}

      <StepList stepIndex={isLast ? STEPS.length : stepIndex} top={1392} />
      <Pip src={pipSrc} />
    </AbsoluteFill>
  );
}

function Opening({ line }: { line: TutorialLine }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rise = spring({ frame, fps, config: { damping: 20, stiffness: 110, mass: 0.8 } });
  const rise2 = spring({ frame: frame - 10, fps, config: { damping: 20, stiffness: 110, mass: 0.8 } });
  return (
    <AbsoluteFill style={{ background: BG, fontFamily: FONT }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 560, textAlign: "center", opacity: Math.min(1, rise) }}>
        <div style={{ display: "inline-block", padding: "8px 22px", borderRadius: 999, background: "#EAF1FF", color: BLUE, fontSize: 28, fontWeight: 700, transform: `translateY(${(1 - rise) * 24}px)` }}>
          教程 · 7 步 · 约 2 分钟
        </div>
      </div>
      <div style={{ position: "absolute", left: 60, right: 60, top: 680, textAlign: "center", opacity: Math.min(1, rise2), transform: `translateY(${(1 - rise2) * 30}px)` }}>
        <div style={{ fontSize: 92, lineHeight: "132px", fontWeight: 700, color: INK, letterSpacing: 2 }}>
          用 AI 视频工作台
          <br />
          做一条自己的短片
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1330, textAlign: "center", fontSize: 38, color: MUTED, opacity: capIn(frame) }}>从导入素材，到导出成片</div>
      <Pip src={undefined} />
    </AbsoluteFill>
  );
}

function capIn(frame: number) {
  return interpolate(frame, [16, 30], [0, 1], { extrapolateRight: "clamp" });
}

function Closing({ line, pipSrc }: { line: TutorialLine; pipSrc?: string }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 18, stiffness: 120, mass: 0.9 } });
  const sub = interpolate(frame, [14, 28], [0, 1], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: BG, fontFamily: FONT }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 640, textAlign: "center", opacity: Math.min(1, pop), transform: `scale(${0.92 + 0.08 * pop})` }}>
        <div style={{ fontSize: 44, color: MUTED }}>工作台入口</div>
        <div style={{ marginTop: 26, display: "inline-block", padding: "18px 46px", borderRadius: 22, background: BLUE, color: "#fff", fontSize: 64, fontWeight: 700 }}>见置顶评论</div>
      </div>
      <div style={{ position: "absolute", left: 48, top: 900, width: 984, textAlign: "center", fontSize: 42, lineHeight: "62px", color: INK, opacity: sub }}>
        工作台在你自己的电脑上运行
        <br />
        <span style={{ color: MUTED, fontSize: 34 }}>素材和成片都保存在本地</span>
      </div>
      <div style={{ position: "absolute", left: 48, top: 1190, width: 984, textAlign: "center", fontSize: 46, lineHeight: "66px", fontWeight: 500, color: INK, opacity: sub }}>
        <CaptionText text={line.text} size={46} />
      </div>
      <Pip src={pipSrc} />
    </AbsoluteFill>
  );
}

export type TutorialProps = { pipSrc?: string };

const Tutorial: React.FC<TutorialProps> = ({ pipSrc }) => (
  <AbsoluteFill style={{ background: BG }}>
    {TUTORIAL_LINES.map((line, i) => {
      const from = TUTORIAL_LINES.slice(0, i).reduce((sum, l) => sum + Math.round(l.dur * FPS), 0);
      return (
        <Sequence key={line.id} from={from} durationInFrames={Math.round(line.dur * FPS)} name={`${line.id} ${STEPS[line.step]}`}>
          {line.kind === "opening" ? <Opening line={line} /> : line.kind === "closing" ? <Closing line={line} pipSrc={pipSrc} /> : <Segment line={line} index={i} pipSrc={pipSrc} />}
        </Sequence>
      );
    })}
  </AbsoluteFill>
);

export const TUTORIAL_DURATION_FRAMES = TUTORIAL_LINES.reduce((sum, l) => sum + Math.round(l.dur * FPS), 0);

export default Tutorial;
