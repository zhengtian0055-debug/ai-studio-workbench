import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Easing } from "remotion";

const GOLD = "#FFE14D";
const WHITE = "#FFFFFF";
const FONT = '"Microsoft YaHei", "微软雅黑", "Microsoft YaHei UI", sans-serif';

const DATA = [
  { v: 6.98, label: "6.98" },
  { v: 12.64, label: "12.64" },
  { v: 15.8, label: "15.80" },
  { v: 17.2, label: "17.20" },
  { v: 21.19, label: "21.19" },
  { v: 25.47, label: "25.47" },
];

const LEFT = 120;
const BAR_W = 110;
const GAP = 36;
const BASE = 1180;
const MAX_H = 620;
const SCALE = 28;

export const PriceBars: React.FC = () => {
  const frame = useCurrentFrame();

  const dim = interpolate(frame, [0, 12, 135, 150], [0, 0.6, 0.6, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const titleIn = interpolate(frame, [0, 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const lineIn = interpolate(frame, [48, 62], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const badgeIn = interpolate(frame, [82, 96], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const badgeScale = interpolate(frame, [82, 98], [1.55, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.back(1.8)),
  });

  return (
    <AbsoluteFill style={{ backgroundColor: "transparent" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(to bottom, rgba(0,0,0,0.76) 0%, rgba(0,0,0,0.6) 60%, rgba(0,0,0,0.0) 78%)",
          opacity: dim,
        }}
      />

      <div
        style={{
          position: "absolute",
          left: 70,
          top: 320,
          width: 940,
          height: 1080,
          borderRadius: 28,
          background: "rgba(8,10,14,0.72)",
          border: "1px solid rgba(255,255,255,0.10)",
          opacity: interpolate(frame, [0, 12, 135, 150], [0, 1, 1, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      />

      <div
        style={{
          position: "absolute",
          top: 400,
          width: "100%",
          textAlign: "center",
          opacity: titleIn,
          fontFamily: FONT,
          fontSize: 50,
          fontWeight: 700,
          color: WHITE,
          letterSpacing: 1,
        }}
      >
        这 6 单，最贵的不到 <span style={{ color: GOLD }}>26 块</span>
      </div>

      {DATA.map((d, i) => {
        const x = LEFT + i * (BAR_W + GAP);
        const h = (d.v / SCALE) * MAX_H;
        const grow = interpolate(frame, [12 + i * 5, 50 + i * 5], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.out(Easing.cubic),
        });
        const hh = h * grow;
        return (
          <React.Fragment key={i}>
            <div
              style={{
                position: "absolute",
                left: x,
                top: BASE - hh,
                width: BAR_W,
                height: hh,
                background: i === DATA.length - 1 ? GOLD : "rgba(255,255,255,0.82)",
                borderRadius: "8px 8px 0 0",
              }}
            />
            <div
              style={{
                position: "absolute",
                left: x - 20,
                width: BAR_W + 40,
                top: BASE - hh - 46,
                textAlign: "center",
                opacity: grow,
                fontFamily: FONT,
                fontSize: 34,
                fontWeight: 700,
                color: i === DATA.length - 1 ? GOLD : WHITE,
              }}
            >
              {d.label}
            </div>
            <div
              style={{
                position: "absolute",
                left: x - 20,
                width: BAR_W + 40,
                top: BASE + 16,
                textAlign: "center",
                opacity: titleIn,
                fontFamily: FONT,
                fontSize: 26,
                color: "rgba(255,255,255,0.55)",
              }}
            >
              第{i + 1}单
            </div>
          </React.Fragment>
        );
      })}

      <div
        style={{
          position: "absolute",
          left: 110,
          top: 604,
          width: 860,
          borderTop: "3px dashed rgba(255,255,255,0.55)",
          opacity: lineIn,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 52,
          top: 566,
          width: 50,
          textAlign: "center",
          opacity: lineIn,
          fontFamily: FONT,
          fontSize: 30,
          color: "rgba(255,255,255,0.7)",
        }}
      >
        26
      </div>

      <div
        style={{
          position: "absolute",
          top: 1290,
          width: "100%",
          display: "flex",
          justifyContent: "center",
          opacity: badgeIn,
        }}
      >
        <div
          style={{
            transform: `scale(${badgeScale})`,
            background: GOLD,
            color: "#111111",
            fontFamily: FONT,
            fontSize: 72,
            fontWeight: 800,
            padding: "18px 46px",
            borderRadius: 18,
            letterSpacing: 4,
          }}
        >
          全部包邮
        </div>
      </div>
    </AbsoluteFill>
  );
};
