import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate, Easing } from "remotion";

const GOLD = "#FFE14D";
const WHITE = "#FFFFFF";
const FONT = '"Microsoft YaHei", "微软雅黑", "Microsoft YaHei UI", sans-serif';

export const DataDemo: React.FC = () => {
  const frame = useCurrentFrame();

  const dim = interpolate(frame, [0, 15, 220, 240], [0, 0.58, 0.58, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const labelOpacity = interpolate(frame, [0, 12, 80, 95], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const count = Math.round(
    interpolate(frame, [10, 80], [0, 3269], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.cubic),
    })
  );

  const shrink = interpolate(frame, [80, 96], [1, 0.55], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  const numberY = interpolate(frame, [80, 96], [0, -118], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });

  const barIn = interpolate(frame, [96, 120], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const barOut = interpolate(frame, [158, 172], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const barW = interpolate(frame, [110, 160], [0, 0.55], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  const keywordIn = interpolate(frame, [165, 185], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const keywordY = interpolate(frame, [165, 185], [34, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const underline = interpolate(frame, [185, 208], [0, 1], {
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
            "linear-gradient(to bottom, rgba(0,0,0,0.74) 0%, rgba(0,0,0,0.58) 58%, rgba(0,0,0,0.0) 76%)",
          opacity: dim,
        }}
      />

      <div
        style={{
          position: "absolute",
          top: 356,
          width: "100%",
          textAlign: "center",
          opacity: labelOpacity,
          fontFamily: FONT,
          fontSize: 34,
          letterSpacing: 6,
          color: "rgba(255,255,255,0.78)",
          fontWeight: 500,
        }}
      >
        前三季度 · 拼多多收入
      </div>

      <div
        style={{
          position: "absolute",
          top: 470 + numberY,
          width: "100%",
          textAlign: "center",
          transform: `scale(${shrink})`,
          transformOrigin: "50% 50%",
          fontFamily: FONT,
          fontWeight: 800,
        }}
      >
        <span
          style={{
            fontSize: 230,
            color: WHITE,
            textShadow: "0 8px 34px rgba(0,0,0,0.6)",
          }}
        >
          {count.toLocaleString()}
        </span>
        <span
          style={{
            fontSize: 148,
            color: GOLD,
            marginLeft: 10,
            textShadow: "0 8px 34px rgba(0,0,0,0.6)",
          }}
        >
          亿
        </span>
      </div>

      <div
        style={{
          position: "absolute",
          top: 760,
          left: 130,
          width: 820,
          opacity: barIn * barOut,
        }}
      >
        <div
          style={{
            fontFamily: FONT,
            fontSize: 46,
            fontWeight: 700,
            color: WHITE,
            marginBottom: 22,
            letterSpacing: 1,
          }}
        >
          一半以上是<span style={{ color: GOLD }}>商家买的流量</span>
        </div>
        <div
          style={{
            display: "flex",
            height: 64,
            borderRadius: 10,
            overflow: "hidden",
            background: "rgba(255,255,255,0.16)",
          }}
        >
          <div style={{ width: `${barW * 100}%`, background: GOLD }} />
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginTop: 14,
            fontFamily: FONT,
            fontSize: 36,
            color: "rgba(255,255,255,0.82)",
          }}
        >
          <span>55%</span>
          <span>45%</span>
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          top: 770,
          width: "100%",
          textAlign: "center",
          opacity: keywordIn,
          transform: `translateY(${keywordY}px)`,
          fontFamily: FONT,
          fontWeight: 800,
        }}
      >
        <div style={{ fontSize: 58, color: WHITE, letterSpacing: 3 }}>
          他卖的不是商品
        </div>
        <div
          style={{
            fontSize: 104,
            color: GOLD,
            marginTop: 12,
            textShadow: "0 8px 30px rgba(0,0,0,0.55)",
          }}
        >
          是位置
        </div>
        <div
          style={{
            width: 260,
            height: 6,
            background: GOLD,
            margin: "26px auto 0",
            transform: `scaleX(${underline})`,
            transformOrigin: "left center",
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
