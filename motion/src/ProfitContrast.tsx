import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Easing } from "remotion";

const GOLD = "#FFE14D";
const WHITE = "#FFFFFF";
const FONT = '"Microsoft YaHei", "微软雅黑", "Microsoft YaHei UI", sans-serif';

export const ProfitContrast: React.FC = () => {
  const frame = useCurrentFrame();

  const dim = interpolate(frame, [0, 12, 198, 212], [0, 0.6, 0.6, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const row1 = interpolate(frame, [0, 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const row2 = interpolate(frame, [70, 84], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const grow2 = interpolate(frame, [78, 140], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const rowsOut = interpolate(frame, [146, 158], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const keywordIn = interpolate(frame, [158, 176], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const underline = interpolate(frame, [178, 200], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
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
          height: 780,
          borderRadius: 28,
          background: "rgba(8,10,14,0.72)",
          border: "1px solid rgba(255,255,255,0.10)",
          opacity: interpolate(frame, [0, 12, 198, 212], [0, 1, 1, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      />

      <div
        style={{
          position: "absolute",
          top: 366,
          width: "100%",
          textAlign: "center",
          opacity: row1 * rowsOut,
          fontFamily: FONT,
          fontSize: 34,
          letterSpacing: 6,
          color: "rgba(255,255,255,0.7)",
        }}
      >
        同一份财报
      </div>

      <div style={{ opacity: row1 * rowsOut }}>
        <div
          style={{
            position: "absolute",
            top: 500,
            left: 130,
            fontFamily: FONT,
            fontSize: 44,
            color: "rgba(255,255,255,0.85)",
            fontWeight: 600,
          }}
        >
          营收同比
        </div>
        <div
          style={{
            position: "absolute",
            top: 456,
            right: 130,
            fontFamily: FONT,
            fontSize: 112,
            fontWeight: 800,
            color: WHITE,
          }}
        >
          0.1%
        </div>
        <div
          style={{
            position: "absolute",
            top: 640,
            left: 130,
            width: 820,
            height: 44,
            background: "rgba(255,255,255,0.16)",
            borderRadius: 8,
          }}
        >
          <div
            style={{
              width: 6,
              height: "100%",
              background: "rgba(255,255,255,0.9)",
              borderRadius: 8,
            }}
          />
        </div>
      </div>

      <div style={{ opacity: row2 * rowsOut }}>
        <div
          style={{
            position: "absolute",
            top: 780,
            left: 130,
            fontFamily: FONT,
            fontSize: 44,
            color: "rgba(255,255,255,0.85)",
            fontWeight: 600,
          }}
        >
          经营利润同比
        </div>
        <div
          style={{
            position: "absolute",
            top: 738,
            right: 130,
            fontFamily: FONT,
            fontSize: 112,
            fontWeight: 800,
            color: GOLD,
          }}
        >
          21%
        </div>
        <div
          style={{
            position: "absolute",
            top: 920,
            left: 130,
            width: 820,
            height: 44,
            background: "rgba(255,255,255,0.16)",
            borderRadius: 8,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${84 * grow2}%`,
              height: "100%",
              background: GOLD,
              borderRadius: 8,
            }}
          />
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          top: 700,
          width: "100%",
          textAlign: "center",
          opacity: keywordIn,
          fontFamily: FONT,
          fontWeight: 800,
        }}
      >
        <div style={{ fontSize: 56, color: WHITE, letterSpacing: 2 }}>
          利润不是涨出来的
        </div>
        <div
          style={{
            fontSize: 100,
            color: GOLD,
            marginTop: 14,
            textShadow: "0 8px 30px rgba(0,0,0,0.55)",
          }}
        >
          是省出来的
        </div>
        <div
          style={{
            width: 280,
            height: 6,
            background: GOLD,
            margin: "28px auto 0",
            transform: `scaleX(${underline})`,
            transformOrigin: "left center",
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
