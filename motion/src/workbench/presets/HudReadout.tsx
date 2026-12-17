import React from "react";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame } from "remotion";
import { BLUE, EASE, EASE_IO, INK, MONO, SANS, p } from "./common";

const BOX_W = 760;
const BOX_H = 300;
const FS = 150; // 数字字号（滚轮行高）

type Props = { label?: string; value?: number; decimals?: number; unit?: string; note?: string };

/** 单个数字位：滚轮式翻牌，只有当低位进位时才滚动一格 */
const Digit: React.FC<{ value: number; place: number; dim: boolean }> = ({ value, place, dim }) => {
  const x = Math.round((value / place) * 1e4) / 1e4; // 规避浮点误差（如 42.8*10 = 427.999…）
  const base = Math.floor(x) % 10;
  const frac = x - Math.floor(x);
  const roll = frac < 0.82 ? 0 : Easing.inOut(Easing.cubic)((frac - 0.82) / 0.18);
  return (
    <div style={{ width: FS * 0.62, height: FS, overflow: "hidden", position: "relative", opacity: dim ? 0.25 : 1 }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: "100%", transform: `translateY(${-roll * FS}px)`, textAlign: "center" }}>
        {[base, (base + 1) % 10].map((d, i) => (
          <div key={i} style={{ height: FS, lineHeight: `${FS}px`, fontSize: FS * 0.92, fontWeight: 800, color: INK, fontVariantNumeric: "tabular-nums" }}>
            {d}
          </div>
        ))}
      </div>
    </div>
  );
};

/**
 * HUD 数据读出：四角括号从角上展开，标签逐字点亮，数字以机械滚轮方式计数到目标值，底部进度条同步填充，右侧状态灯闪烁。
 */
export const HudReadout: React.FC<Props> = ({ label = "今日骑行里程", value = 42.8, decimals = 1, unit = "km", note = "DATA · LIVE" }) => {
  const frame = useCurrentFrame();
  const corner = (i: number) => p(frame, i * 3, i * 3 + 14, EASE_IO);
  const corners = [corner(0), corner(1), corner(2), corner(3)];
  const labelIn = p(frame, 8, 26, EASE);
  const count = interpolate(p(frame, 10, 72, Easing.out(Easing.cubic)), [0, 1], [0, value]);
  const bar = p(frame, 14, 72, Easing.out(Easing.cubic));
  const blink = Math.sin(frame / 3) > 0.2 ? 1 : 0.3;
  const noise = random(`n-${Math.floor(frame / 2)}`);
  const jitter = (1 - p(frame, 0, 30)) * 2;

  const intDigits = Math.max(1, String(Math.floor(value)).length);
  const places = Array.from({ length: intDigits }, (_, i) => Math.pow(10, intDigits - 1 - i));

  const L = 56; // 括号边长
  const arm = (len: number, thick: number, vertical: boolean): React.CSSProperties => (vertical ? { width: thick, height: len } : { width: len, height: thick });
  const thick = 5;
  const cornerStyle = (i: number): React.CSSProperties => {
    const c = corners[i];
    return { position: "absolute", ...arm(L * c, thick, false) };
  };
  const cornerStyleV = (i: number): React.CSSProperties => {
    const c = corners[i];
    return { position: "absolute", ...arm(L * c, thick, true) };
  };

  return (
    <AbsoluteFill style={{ fontFamily: SANS, justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "relative", width: BOX_W, height: BOX_H, transform: `translate(${(noise - 0.5) * jitter}px, 0)` }}>
        {/* 四角括号 */}
        <div style={{ ...cornerStyle(0), left: 0, top: 0, background: BLUE }} />
        <div style={{ ...cornerStyleV(0), left: 0, top: 0, background: BLUE }} />
        <div style={{ ...cornerStyle(1), right: 0, top: 0, background: BLUE }} />
        <div style={{ ...cornerStyleV(1), right: 0, top: 0, background: BLUE }} />
        <div style={{ ...cornerStyle(2), left: 0, bottom: 0, background: BLUE }} />
        <div style={{ ...cornerStyleV(2), left: 0, bottom: 0, background: BLUE }} />
        <div style={{ ...cornerStyle(3), right: 0, bottom: 0, background: BLUE }} />
        <div style={{ ...cornerStyleV(3), right: 0, bottom: 0, background: BLUE }} />

        {/* 标签 */}
        <div style={{ position: "absolute", left: 36, top: 40, display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ width: 12, height: 12, background: BLUE, transform: `rotate(45deg) scale(${labelIn})` }} />
          <div style={{ fontSize: 32, letterSpacing: 8, color: "#5B6B85", fontWeight: 600, clipPath: `inset(0 ${(1 - labelIn) * 100}% 0 0)` }}>{label}</div>
        </div>

        {/* 数字滚轮 */}
        <div style={{ position: "absolute", left: 36, bottom: 66, display: "flex", alignItems: "flex-end" }}>
          {places.map((place, i) => (
            <Digit key={i} value={count} place={place} dim={i < intDigits - 1 && count < place} />
          ))}
          {decimals > 0 ? (
            <>
              <div style={{ height: FS, lineHeight: `${FS}px`, fontSize: FS * 0.92, fontWeight: 800, color: BLUE, width: FS * 0.3, textAlign: "center" }}>.</div>
              {Array.from({ length: decimals }, (_, i) => (
                <Digit key={`d${i}`} value={count * Math.pow(10, i + 1)} place={1} dim={false} />
              ))}
            </>
          ) : null}
          <div style={{ fontSize: 40, color: "#5B6B85", marginLeft: 16, marginBottom: 22, letterSpacing: 2, opacity: p(frame, 30, 44, EASE) }}>{unit}</div>
        </div>

        {/* 右侧状态灯 + 小字 */}
        <div style={{ position: "absolute", right: 36, top: 40, display: "flex", alignItems: "center", gap: 12, opacity: labelIn }}>
          <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#2BD47A", opacity: blink, boxShadow: `0 0 ${10 * blink}px #2BD47A` }} />
          <div style={{ fontFamily: MONO, fontSize: 24, letterSpacing: 4, color: "#5B6B85" }}>{note}</div>
        </div>

        {/* 进度条 */}
        <div style={{ position: "absolute", left: 36, right: 36, bottom: 36, height: 6, background: "rgba(57,120,246,0.15)", borderRadius: 3, overflow: "hidden" }}>
          <div style={{ width: `${bar * 100}%`, height: "100%", background: BLUE, borderRadius: 3 }} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

export default HudReadout;
