import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import Robot from "./Robot";
import { COLORS, FONT } from "./promo-data";

export const Cover: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(165deg, #FAFCFF 0%, #F1F6FD 48%, #E7F0FC 100%)",
        fontFamily: FONT,
        overflow: "hidden",
      }}
    >
      <div style={{ position: "absolute", left: -200, top: -180, width: 820, height: 820, borderRadius: "50%", background: "radial-gradient(closest-side, rgba(57,120,246,0.22), rgba(57,120,246,0))" }} />
      <div style={{ position: "absolute", right: -240, top: 640, width: 900, height: 900, borderRadius: "50%", background: "radial-gradient(closest-side, rgba(255,138,61,0.22), rgba(255,138,61,0))" }} />
      <AbsoluteFill
        style={{
          backgroundImage: "radial-gradient(rgba(23,32,51,0.07) 1.5px, transparent 1.5px)",
          backgroundSize: "46px 46px",
          maskImage: "linear-gradient(180deg, rgba(0,0,0,0.9), rgba(0,0,0,0.2) 72%, transparent)",
          WebkitMaskImage: "linear-gradient(180deg, rgba(0,0,0,0.9), rgba(0,0,0,0.2) 72%, transparent)",
        }}
      />
      <div style={{ position: "absolute", right: -200, top: -180, width: 600, height: 600, borderRadius: "50%", border: "2px solid rgba(57,120,246,0.16)" }} />
      <div style={{ position: "absolute", right: -100, top: -80, width: 400, height: 400, borderRadius: "50%", border: "2px solid rgba(57,120,246,0.10)" }} />

      {/* top tag */}
      <div style={{ position: "absolute", top: 122, width: "100%", display: "flex", justifyContent: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 26px", borderRadius: 999, background: "#FFFFFF", border: "2px solid #D6E2F4", color: COLORS.blueDark, fontSize: 28, fontWeight: 800, letterSpacing: 1.5, boxShadow: "0 10px 24px rgba(23,32,51,0.08)" }}>
          <span style={{ width: 12, height: 12, borderRadius: 6, background: COLORS.orange, display: "inline-block" }} />
          AI STUDIO · 7 步实操教程
        </div>
      </div>

      {/* title */}
      <div style={{ position: "absolute", top: 200, width: "100%", textAlign: "center" }}>
        <div style={{ fontSize: 108, fontWeight: 900, color: COLORS.ink, lineHeight: 1.1 }}>
          我让 <span style={{ color: COLORS.blue }}>AI</span>
        </div>
        <div style={{ fontSize: 98, fontWeight: 900, color: COLORS.ink, lineHeight: 1.15 }}>给自己造了个</div>
        <div style={{ position: "relative", display: "inline-block", fontSize: 148, fontWeight: 900, color: COLORS.blue, lineHeight: 1.16, letterSpacing: 2 }}>
          视频工作室
          <div style={{ position: "absolute", left: 30, right: 20, bottom: 6, height: 16, borderRadius: 8, background: "linear-gradient(90deg, rgba(255,138,61,0), rgba(255,138,61,0.85), rgba(255,138,61,0))", zIndex: -1 }} />
        </div>
      </div>

      {/* punch line ribbon */}
      <div style={{ position: "absolute", top: 706, width: "100%", display: "flex", justifyContent: "center" }}>
        <div style={{ padding: "13px 32px", borderRadius: 20, background: "#FFFDF8", color: COLORS.ink, fontSize: 44, fontWeight: 900, transform: "rotate(-2.5deg)", boxShadow: "0 16px 36px rgba(23,32,51,0.14)", border: `4px solid ${COLORS.orange}` }}>
          结果……它开始<span style={{ color: COLORS.orangeDeep }}>加班</span>了
        </div>
      </div>

      {/* scattered real photos */}
      {[
        { n: 1, x: 28, y: 1236, rot: -12, w: 168 },
        { n: 4, x: 78, y: 1412, rot: 7, w: 186 },
        { n: 2, x: 884, y: 1200, rot: 10, w: 166 },
        { n: 3, x: 850, y: 1390, rot: -7, w: 186 },
      ].map((p, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: p.x,
            top: p.y,
            width: p.w,
            height: p.w * 1.333,
            background: "#FFFFFF",
            padding: 8,
            boxSizing: "border-box",
            borderRadius: 13,
            transform: `rotate(${p.rot}deg)`,
            boxShadow: "0 18px 36px rgba(23,32,51,0.18)",
            border: "1px solid #E4EBF5",
            zIndex: 8 + i,
          }}
        >
          <Img src={staticFile(`photos/p${p.n}.jpg`)} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 7, display: "block" }} />
        </div>
      ))}

      {/* real workbench screenshot card */}
      <div
        style={{
          position: "absolute",
          left: 62,
          top: 902,
          width: 452,
          height: 700,
          borderRadius: 34,
          overflow: "hidden",
          border: "6px solid #FFFFFF",
          boxShadow: "0 34px 70px rgba(23,32,51,0.22)",
          transform: "rotate(-5deg)",
          background: "#F5F7FB",
          zIndex: 15,
        }}
      >
        <Img src={staticFile("screens/delivery.jpg")} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 22%" }} />
        <div style={{ position: "absolute", left: 14, top: 14, padding: "7px 15px", borderRadius: 999, background: "rgba(255,255,255,0.95)", border: "1.5px solid #D6E2F4", color: COLORS.ink, fontSize: 21, fontWeight: 800, display: "flex", alignItems: "center", gap: 8, boxShadow: "0 6px 16px rgba(23,32,51,0.10)" }}>
          <span style={{ width: 10, height: 10, borderRadius: 5, background: COLORS.green, display: "inline-block" }} />
          真实工作台页面
        </div>
      </div>

      {/* robot */}
      <div style={{ position: "absolute", left: 560, top: 850, width: 448, height: 560, zIndex: 30, transform: `translateY(${Math.sin(f * 0.2) * 3}px)`, filter: "drop-shadow(0 26px 26px rgba(23,32,51,0.16))" }}>
        <Robot expr="happy" frame={f} width={448} height={560} />
      </div>

      {/* bottom strip */}
      <div style={{ position: "absolute", left: 60, right: 60, top: 1646, height: 104, borderRadius: 28, background: "#FFFFFF", border: "1.5px solid #DCE6F4", display: "flex", alignItems: "center", justifyContent: "center", gap: 14, zIndex: 50, boxShadow: "0 18px 40px rgba(23,32,51,0.12)" }}>
        <span style={{ color: "#FFFFFF", background: COLORS.blue, borderRadius: 10, padding: "3px 12px", fontSize: 26, fontWeight: 900 }}>7 步</span>
        <span style={{ color: COLORS.ink, fontSize: 26, fontWeight: 800 }}>导入 → AI 看懂 → 分镜 → 动画 → 合成 → 交付</span>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1776, textAlign: "center", color: COLORS.sub, fontSize: 25, fontWeight: 700, letterSpacing: 0.5, zIndex: 50 }}>
        AI 负责理解与规划 · 本地工具负责执行 · 你负责目标与审核
      </div>
    </AbsoluteFill>
  );
};

export default Cover;