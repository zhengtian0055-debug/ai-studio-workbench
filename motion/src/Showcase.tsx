import React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";

const W = 1080;
const H = 1920;
const DURATION = 300;

const EASE = Easing.bezier(0.16, 1, 0.3, 1);
const EASE_IO = Easing.bezier(0.65, 0, 0.35, 1);

const p = (
  frame: number,
  start: number,
  end: number,
  easing: (t: number) => number = EASE
) =>
  interpolate(frame, [start, end], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing,
  });

const SERIF = "'Noto Serif SC','Songti SC','SimSun',serif";
const SANS = "'Microsoft YaHei','PingFang SC','Noto Sans SC',sans-serif";
const MONO = "'SF Mono','Consolas','Menlo',monospace";

const rand = (seed: number) => {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

type Flake = {
  x: number;
  y: number;
  r: number;
  speed: number;
  drift: number;
  op: number;
};

const makeFlakes = (
  count: number,
  seed: number,
  rMin: number,
  rMax: number,
  speedMin: number,
  speedMax: number,
  opMin: number,
  opMax: number
): Flake[] =>
  Array.from({ length: count }, (_, i) => ({
    x: rand(seed + i) * W,
    y: rand(seed + i + 91) * H,
    r: rMin + rand(seed + i + 17) * (rMax - rMin),
    speed: speedMin + rand(seed + i + 31) * (speedMax - speedMin),
    drift: (rand(seed + i + 47) - 0.5) * 2,
    op: opMin + rand(seed + i + 63) * (opMax - opMin),
  }));

const SNOW = [
  { items: makeFlakes(34, 10, 1.0, 2.1, 0.5, 1.1, 0.25, 0.55), blur: false },
  { items: makeFlakes(20, 100, 2.3, 4.0, 0.9, 1.7, 0.22, 0.48), blur: true },
  { items: makeFlakes(10, 200, 4.8, 7.8, 1.4, 2.4, 0.18, 0.38), blur: true },
];

const ROUTE: [number, number][] = [
  [130, 1450],
  [300, 1395],
  [470, 1432],
  [650, 1352],
  [900, 1392],
];

const SEGMENTS = ROUTE.slice(1).map((b, i) => {
  const a = ROUTE[i];
  return { a, b, len: Math.hypot(b[0] - a[0], b[1] - a[1]) };
});
const ROUTE_TOTAL = SEGMENTS.reduce((sum, s) => sum + s.len, 0);
const ROUTE_PATH = ROUTE.map((pt, i) => `${i === 0 ? "M" : "L"} ${pt[0]} ${pt[1]}`).join(" ");

const routePoint = (t: number): [number, number] => {
  let d = Math.max(0, Math.min(1, t)) * ROUTE_TOTAL;
  for (const s of SEGMENTS) {
    if (d <= s.len) {
      const k = s.len === 0 ? 0 : d / s.len;
      return [s.a[0] + (s.b[0] - s.a[0]) * k, s.a[1] + (s.b[1] - s.a[1]) * k];
    }
    d -= s.len;
  }
  return ROUTE[ROUTE.length - 1];
};

const MaskReveal: React.FC<{
  progress: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
  from?: number;
}> = ({ progress, children, style, from = 110 }) => (
  <div style={{ overflow: "hidden", ...style }}>
    <div
      style={{
        transform: `translateY(${(1 - progress) * from}%)`,
        opacity: progress,
      }}
    >
      {children}
    </div>
  </div>
);

export const Showcase: React.FC = () => {
  const frame = useCurrentFrame();

  const bgScale = interpolate(frame, [0, DURATION], [1.04, 1.11], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const bgY = interpolate(frame, [0, DURATION], [-8, 8], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const bgIn = p(frame, 12, 55);
  const hudIn = p(frame, 18, 60);
  const hudOut = p(frame, 270, 292);
  const hudOpacity = hudIn * (1 - hudOut);

  const titleIn = p(frame, 54, 116);
  const titleOut = p(frame, 238, 258);
  const titleOpacity = titleIn * (1 - titleOut);
  const titleLS = interpolate(frame, [54, 150], [0.34, 0.16], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE_IO,
  });

  const labelIn = p(frame, 34, 82);
  const lineIn = p(frame, 92, 148);
  const subIn1 = p(frame, 136, 176);
  const subIn2 = p(frame, 156, 196);
  const subOut = p(frame, 236, 256);

  const routeIn = p(frame, 172, 238);
  const routeOut = p(frame, 238, 258);
  const routeOpacity = routeIn * (1 - routeOut);
  const routeDraw = routeIn;
  const dot = routePoint(routeDraw);
  const routeDotOp = p(frame, 218, 244) * (1 - routeOut);

  const sweepX = interpolate(frame, [98, 194], [-720, 1320], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE_IO,
  });

  const snowIn = p(frame, 28, 88);
  const snowOut = 1 - p(frame, 268, 300);
  const snowOpacity = snowIn * snowOut;

  const endIn = p(frame, 254, 286);

  return (
    <AbsoluteFill style={{ backgroundColor: "#05080B", overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          transform: `scale(${bgScale}) translateY(${bgY}px)`,
          transformOrigin: "50% 45%",
          opacity: bgIn,
        }}
      >
        <Img
          src={staticFile("img/night6117_blur.jpg")}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </AbsoluteFill>

      <AbsoluteFill
        style={{
          background: [
            "radial-gradient(900px 700px at 72% 30%, rgba(232,168,124,0.20), transparent 70%)",
            "radial-gradient(900px 900px at 18% 78%, rgba(43,58,74,0.58), transparent 72%)",
            "linear-gradient(180deg, rgba(4,7,10,0.86) 0%, rgba(4,7,10,0.34) 42%, rgba(4,7,10,0.92) 100%)",
          ].join(", "),
        }}
      />

      <div
        style={{
          position: "absolute",
          top: 180,
          right: -18,
          fontFamily: SERIF,
          fontSize: 520,
          lineHeight: 0.8,
          letterSpacing: "-0.04em",
          color: "#FFFFFF",
          opacity: 0.028 * (1 - hudOut),
          mixBlendMode: "screen",
        }}
      >
        01
      </div>

      <div
        style={{
          position: "absolute",
          top: -240,
          left: 0,
          width: 260,
          height: 2400,
          background:
            "linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.55) 50%, rgba(255,255,255,0) 100%)",
          transform: `translateX(${sweepX}px) rotate(16deg)`,
          filter: "blur(16px)",
          mixBlendMode: "screen",
          opacity: 0.14 * (1 - titleOut),
        }}
      />

      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at 50% 100%, rgba(214,228,240,0.10), transparent 62%)",
          opacity: 0.9,
        }}
      />

      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <filter id="snowBlur" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="1.6" />
          </filter>
        </defs>
        <g opacity={snowOpacity}>
          {SNOW.map((layer, li) => (
            <g key={li} filter={layer.blur ? "url(#snowBlur)" : undefined}>
              {layer.items.map((f, i) => {
                const y = (f.y + frame * f.speed) % (H + 30);
                const x = f.x + Math.sin((frame + i * 17) / 38) * f.drift * 11;
                return (
                  <circle
                    key={`${li}-${i}`}
                    cx={x}
                    cy={y}
                    r={f.r}
                    fill="#EAF2FF"
                    opacity={f.op}
                  />
                );
              })}
            </g>
          ))}
        </g>
      </svg>

      <div
        style={{
          position: "absolute",
          top: 600,
          width: W,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          opacity: titleOpacity,
        }}
      >
        <div
          style={{
            fontFamily: MONO,
            fontSize: 18,
            letterSpacing: 6,
            color: "#8FA3B0",
            opacity: 0.7 * labelIn,
            marginBottom: 20,
          }}
        >
          A WINTER STORY
        </div>

        <MaskReveal progress={titleIn} style={{ paddingBottom: 12 }}>
          <div
            style={{
              transform: `translateY(${-titleOut * 26}%)`,
              fontFamily: SERIF,
              fontSize: 112,
              fontWeight: 400,
              lineHeight: 1.05,
              letterSpacing: `${titleLS}em`,
              paddingLeft: titleLS * 112,
              color: "#F2F4F5",
              whiteSpace: "nowrap",
              textShadow: "0 2px 34px rgba(0,0,0,0.55)",
            }}
          >
            长治的冬天
          </div>
        </MaskReveal>

        <div
          style={{
            marginTop: 26,
            width: 360 * lineIn,
            height: 1,
            background:
              "linear-gradient(90deg, rgba(255,255,255,0), rgba(232,168,124,0.9), rgba(255,255,255,0))",
            opacity: lineIn,
          }}
        />
      </div>

      <div
        style={{
          position: "absolute",
          top: 860,
          width: W,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          opacity: 1 - subOut,
        }}
      >
        <MaskReveal progress={subIn1}>
          <div
            style={{
              fontFamily: SANS,
              fontSize: 38,
              fontWeight: 300,
              letterSpacing: "0.24em",
              paddingLeft: 9,
              color: "#C9CDD2",
              whiteSpace: "nowrap",
              textShadow: "0 2px 22px rgba(0,0,0,0.5)",
            }}
          >
            别人往家赶
          </div>
        </MaskReveal>
        <MaskReveal progress={subIn2} style={{ marginTop: 6 }}>
          <div
            style={{
              fontFamily: SANS,
              fontSize: 38,
              fontWeight: 300,
              letterSpacing: "0.24em",
              paddingLeft: 9,
              color: "#E8A87C",
              whiteSpace: "nowrap",
              textShadow: "0 2px 22px rgba(0,0,0,0.5)",
            }}
          >
            我往健身房赶
          </div>
        </MaskReveal>
      </div>

      <svg
        width={W}
        height={H}
        style={{ position: "absolute", inset: 0, opacity: routeOpacity }}
      >
        <path
          d={ROUTE_PATH}
          fill="none"
          stroke="#FC4C02"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={1 - routeDraw}
          opacity={0.9}
        />
        {[ROUTE[0], ROUTE[ROUTE.length - 1]].map((pt, i) => (
          <circle
            key={i}
            cx={pt[0]}
            cy={pt[1]}
            r={4}
            fill="#FC4C02"
            opacity={routeDotOp}
          />
        ))}
        <circle cx={dot[0]} cy={dot[1]} r={16} fill="#FC4C02" opacity={0.16} />
        <circle cx={dot[0]} cy={dot[1]} r={5} fill="#FC4C02" opacity={routeDotOp} />
        <text
          x={ROUTE[0][0] - 2}
          y={ROUTE[0][1] + 42}
          fill="#8FA3B0"
          fontFamily={MONO}
          fontSize={16}
          letterSpacing={3}
          opacity={0.55 * routeIn}
        >
          06:40
        </text>
        <text
          x={ROUTE[ROUTE.length - 1][0] + 2}
          y={ROUTE[ROUTE.length - 1][1] - 26}
          fill="#8FA3B0"
          fontFamily={MONO}
          fontSize={16}
          letterSpacing={3}
          textAnchor="end"
          opacity={0.55 * routeIn}
        >
          07:20
        </text>
        <text
          x={W / 2}
          y={1508}
          fill="#8FA3B0"
          fontFamily={SANS}
          fontSize={18}
          letterSpacing={6}
          textAnchor="middle"
          opacity={0.48 * routeIn}
        >
          从家到健身房
        </text>
      </svg>

      <div
        style={{
          position: "absolute",
          top: 806,
          width: W,
          textAlign: "center",
          opacity: endIn,
        }}
      >
        <MaskReveal progress={endIn} from={80}>
          <div
            style={{
              fontFamily: SERIF,
              fontSize: 46,
              fontWeight: 400,
              letterSpacing: "0.18em",
              paddingLeft: 8,
              color: "#F2F4F5",
            }}
          >
            你的冬天怎么过？
          </div>
        </MaskReveal>
        <div
          style={{
            margin: "26px auto 0",
            width: 180 * endIn,
            height: 1,
            background:
              "linear-gradient(90deg, rgba(255,255,255,0), rgba(232,168,124,0.85), rgba(255,255,255,0))",
          }}
        />
        <div
          style={{
            marginTop: 22,
            fontFamily: MONO,
            fontSize: 16,
            letterSpacing: 4,
            color: "#8FA3B0",
            opacity: 0.8,
          }}
        >
          2026.12.08 / CHANGZHI
        </div>
      </div>

      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <g
          fill="none"
          stroke="#8FA3B0"
          strokeWidth={1}
          opacity={0.3 * hudOpacity}
        >
          <path d="M40 96 V40 H96" />
          <path d={`M${W - 40} 96 V40 H${W - 96}`} />
          <path d={`M40 ${H - 96} V${H - 40} H96`} />
          <path d={`M${W - 40} ${H - 96} V${H - 40} H${W - 96}`} />
        </g>
      </svg>

      <div
        style={{
          position: "absolute",
          top: 66,
          left: 112,
          fontFamily: MONO,
          fontSize: 17,
          letterSpacing: 3,
          color: "#8FA3B0",
          opacity: 0.58 * hudOpacity,
        }}
      >
        CHANGZHI / 36.19°N
      </div>
      <div
        style={{
          position: "absolute",
          top: 66,
          right: 112,
          fontFamily: MONO,
          fontSize: 17,
          letterSpacing: 3,
          color: "#8FA3B0",
          opacity: 0.58 * hudOpacity,
        }}
      >
        2026.12.08
      </div>
      <div
        style={{
          position: "absolute",
          bottom: 66,
          left: 112,
          fontFamily: MONO,
          fontSize: 17,
          letterSpacing: 3,
          color: "#8FA3B0",
          opacity: 0.5 * hudOpacity,
        }}
      >
        POWERTIME / 06:40
      </div>
      <div
        style={{
          position: "absolute",
          bottom: 66,
          right: 112,
          fontFamily: MONO,
          fontSize: 17,
          letterSpacing: 3,
          color: "#8FA3B0",
          opacity: 0.5 * hudOpacity,
        }}
      >
        WINTER / 01
      </div>

      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <filter id="grain">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.8"
              numOctaves="2"
              seed="7"
              stitchTiles="stitch"
            />
            <feColorMatrix type="saturate" values="0" />
          </filter>
        </defs>
        <rect
          width={W}
          height={H}
          filter="url(#grain)"
          opacity={0.055}
          style={{ mixBlendMode: "overlay" }}
        />
      </svg>

      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at 50% 45%, transparent 42%, rgba(0,0,0,0.55) 100%)",
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};
