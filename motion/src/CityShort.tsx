import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";

const W = 1080;
const H = 1920;
const DUR = 300;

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

const S = 52;
const CX = 540;
const CY = 1180;
const C30 = 0.8660254;
const S30 = 0.5;

const iso = (x: number, y: number, z: number): [number, number] => [
  CX + (x - y) * C30 * S,
  CY + (x + y) * S30 * S - z * S,
];

const pts = (arr: [number, number][]) =>
  arr.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(" ");

type B = { x: number; y: number; w: number; d: number; h: number; seed: number };

const BUILDINGS: B[] = [];
for (let i = 0; i < 7; i++) {
  for (let j = 0; j < 7; j++) {
    const r0 = rand(i * 13 + j * 7 + 3);
    const isCenter = i === 3 && j === 3;
    if (r0 > 0.84 && !isCenter) continue;
    const x = i * 1.9 - 5.7;
    const y = j * 1.9 - 5.7;
    const w = 0.8 + rand(i * 7 + j * 3 + 11) * 0.28;
    const d = 0.8 + rand(i * 11 + j * 5 + 23) * 0.28;
    let h = 0.55 + Math.pow(rand(i * 17 + j * 19 + 5), 2.2) * 4.6;
    if (isCenter) h = 6.6;
    if (i === 1 && j === 5) h = 3.9;
    BUILDINGS.push({ x, y, w, d, h, seed: i * 100 + j });
  }
}
BUILDINGS.sort((a, b) => a.x + a.y - (b.x + b.y));

const TARGET = BUILDINGS.find((b) => b.seed === 303) || BUILDINGS[0];
const TX = TARGET.x + TARGET.w / 2;
const TY = TARGET.y + TARGET.d / 2;
const TP = iso(TX, TY, TARGET.h);

const Windows: React.FC<{ b: B; lit: number }> = ({ b, lit }) => {
  const nodes: React.ReactNode[] = [];
  const rows = Math.max(2, Math.floor((b.h - 0.5) / 0.42));
  const zStep = (b.h - 0.5) / rows;
  const colsY = Math.max(2, Math.floor(b.d / 0.28));
  const colsX = Math.max(2, Math.floor(b.w / 0.28));
  const wz = 0.16;
  const wy = 0.13;
  const wx = 0.13;

  for (let r = 0; r < rows; r++) {
    const z = 0.35 + r * zStep;
    for (let c = 0; c < colsY; c++) {
      const y0 = b.y + 0.12 + (c * (b.d - 0.24)) / colsY;
      const on = rand(b.seed * 31 + r * 7 + c * 13) < lit;
      if (!on && rand(b.seed * 17 + r * 3 + c * 5) < 0.5) continue;
      const q: [number, number][] = [
        iso(b.x + b.w + 0.02, y0, z),
        iso(b.x + b.w + 0.02, y0 + wy, z),
        iso(b.x + b.w + 0.02, y0 + wy, z + wz),
        iso(b.x + b.w + 0.02, y0, z + wz),
      ];
      nodes.push(
        <polygon
          key={`x${r}-${c}`}
          points={pts(q)}
          fill={on ? "#E8A87C" : "#2E3D4A"}
          opacity={on ? 0.5 + 0.4 * rand(b.seed + r * 2 + c) : 0.32}
        />
      );
    }
    for (let c = 0; c < colsX; c++) {
      const x0 = b.x + 0.12 + (c * (b.w - 0.24)) / colsX;
      const on = rand(b.seed * 23 + r * 11 + c * 17) < lit;
      if (!on && rand(b.seed * 13 + r * 5 + c * 7) < 0.5) continue;
      const q: [number, number][] = [
        iso(x0, b.y + b.d + 0.02, z),
        iso(x0 + wx, b.y + b.d + 0.02, z),
        iso(x0 + wx, b.y + b.d + 0.02, z + wz),
        iso(x0, b.y + b.d + 0.02, z + wz),
      ];
      nodes.push(
        <polygon
          key={`y${r}-${c}`}
          points={pts(q)}
          fill={on ? "#E8A87C" : "#2E3D4A"}
          opacity={on ? 0.45 + 0.4 * rand(b.seed + r * 3 + c) : 0.3}
        />
      );
    }
  }
  return <>{nodes}</>;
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
  { items: makeFlakes(60, 10, 0.8, 1.8, 0.4, 0.9, 0.2, 0.5), blur: false },
  { items: makeFlakes(34, 100, 2.0, 3.4, 0.8, 1.5, 0.18, 0.42), blur: true },
  { items: makeFlakes(16, 200, 4.2, 6.8, 1.3, 2.2, 0.14, 0.32), blur: true },
];

const GRID_K = [-6.65, -4.75, -2.85, -0.95, 0.95, 2.85, 4.75, 6.65];

const TITLE_CHARS = ["长", "治", "的", "冬", "天"];
const COORD = "CHANGZHI / 36.19°N / 113.11°E";

export const CityShort: React.FC = () => {
  const frame = useCurrentFrame();

  const bgIn = p(frame, 0, 10);
  const bootIn = p(frame, 6, 20);
  const bootOut = 1 - p(frame, 30, 42);
  const bootLine = p(frame, 6, 28, EASE_IO);
  const typed = COORD.slice(0, Math.floor(p(frame, 9, 30) * COORD.length));

  const cityIn = p(frame, 40, 100);
  const cityZoom =
    1 + 0.055 * p(frame, 120, 215) - 0.02 * p(frame, 228, 250);
  const cityPanX = -20 * p(frame, 120, 215);
  const cityPanY = -16 * p(frame, 120, 215) + 36 * p(frame, 230, 262);

  const bigIn = p(frame, 162, 182);
  const bigOut = p(frame, 210, 226);
  const bigPresence = bigIn * (1 - bigOut);
  const cityOpacity = cityIn * (1 - 0.45 * bigPresence) * (1 - 0.55 * p(frame, 230, 262));
  const snowOpacity = p(frame, 30, 78) * (1 - 0.35 * p(frame, 228, 268));

  const lit = 0.05 + 0.6 * p(frame, 110, 215);

  const titleIn = p(frame, 36, 58);
  const titleOut = p(frame, 96, 114);
  const titleOp = titleIn * (1 - titleOut);
  const titleShift = -18 * p(frame, 96, 114);

  const lockIn = p(frame, 232, 264);
  const lockOp = lockIn * (1 - p(frame, 290, 300));

  const dataIn = p(frame, 106, 138);
  const temp = Math.round(-6 * p(frame, 110, 152, EASE_IO));

  const lockP = p(frame, 120, 154);
  const lockOut = 1 - p(frame, 158, 172);
  const crossOp = lockP * lockOut;

  const bigLS = interpolate(frame, [162, 206], [0.34, 0.22], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const glitch = frame >= 166 && frame <= 173 ? (frame % 2 ? 4 : -4) : 0;

  const endFade = p(frame, 292, 300);
  const progress = Math.min(1, frame / DUR);

  const sec = frame / 30;
  const tc = `00:${sec < 10 ? "0" : ""}${sec.toFixed(1)}`;

  return (
    <AbsoluteFill style={{ backgroundColor: "#05070A", overflow: "hidden", opacity: bgIn }}>
      <AbsoluteFill
        style={{
          backgroundImage:
            "radial-gradient(rgba(143,163,176,0.13) 1px, transparent 1px)",
          backgroundSize: "36px 36px",
          opacity: 0.55 * p(frame, 12, 50),
        }}
      />

      <AbsoluteFill
        style={{
          background:
            "radial-gradient(900px 760px at 50% 46%, rgba(52,74,92,0.32), transparent 72%), radial-gradient(700px 520px at 18% 84%, rgba(232,168,124,0.10), transparent 70%)",
        }}
      />

      <svg
        width={W}
        height={H}
        style={{
          position: "absolute",
          inset: 0,
          opacity: cityOpacity,
          transform: `scale(${cityZoom}) translate(${cityPanX}px, ${cityPanY}px)`,
          transformOrigin: "540px 1060px",
        }}
      >
        <defs>
          <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0B1218" />
            <stop offset="1" stopColor="#060A0E" />
          </linearGradient>
          <linearGradient id="roof" x1="0" y1="0" x2="0.6" y2="1">
            <stop offset="0" stopColor="#33414E" />
            <stop offset="1" stopColor="#1B252E" />
          </linearGradient>
          <filter id="snowBlur" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="1.6" />
          </filter>
        </defs>

        <polygon
          points={pts([
            iso(-6.8, -6.8, 0),
            iso(6.8, -6.8, 0),
            iso(6.8, 6.8, 0),
            iso(-6.8, 6.8, 0),
          ])}
          fill="url(#ground)"
          opacity={0.85}
        />

        {GRID_K.map((k, i) => (
          <g key={i} stroke="rgba(120,150,170,0.16)" strokeWidth={1}>
            <line
              x1={iso(-6.8, k, 0)[0]}
              y1={iso(-6.8, k, 0)[1]}
              x2={iso(6.8, k, 0)[0]}
              y2={iso(6.8, k, 0)[1]}
            />
            <line
              x1={iso(k, -6.8, 0)[0]}
              y1={iso(k, -6.8, 0)[1]}
              x2={iso(k, 6.8, 0)[0]}
              y2={iso(k, 6.8, 0)[1]}
            />
          </g>
        ))}

        {BUILDINGS.map((b) => {
          const top: [number, number][] = [
            iso(b.x, b.y, b.h),
            iso(b.x + b.w, b.y, b.h),
            iso(b.x + b.w, b.y + b.d, b.h),
            iso(b.x, b.y + b.d, b.h),
          ];
          const right: [number, number][] = [
            iso(b.x + b.w, b.y, b.h),
            iso(b.x + b.w, b.y + b.d, b.h),
            iso(b.x + b.w, b.y + b.d, 0),
            iso(b.x + b.w, b.y, 0),
          ];
          const left: [number, number][] = [
            iso(b.x, b.y + b.d, b.h),
            iso(b.x + b.w, b.y + b.d, b.h),
            iso(b.x + b.w, b.y + b.d, 0),
            iso(b.x, b.y + b.d, 0),
          ];
          return (
            <g key={b.seed}>
              <polygon points={pts(left)} fill="#0B1117" />
              <polygon points={pts(right)} fill="#121A22" />
              <polygon
                points={pts(top)}
                fill="url(#roof)"
                stroke="rgba(206,224,236,0.4)"
                strokeWidth={1.2}
              />
              <Windows b={b} lit={lit} />
            </g>
          );
        })}

        <g opacity={crossOp}>
          <line x1={TP[0] - 34} y1={TP[1]} x2={TP[0] + 34} y2={TP[1]} stroke="#E8A87C" strokeWidth={1} opacity={0.7} />
          <line x1={TP[0]} y1={TP[1] - 34} x2={TP[0]} y2={TP[1] + 34} stroke="#E8A87C" strokeWidth={1} opacity={0.7} />
          {[
            [TP[0] - 44, TP[1] - 44, 1, 1],
            [TP[0] + 44, TP[1] - 44, -1, 1],
            [TP[0] - 44, TP[1] + 44, 1, -1],
            [TP[0] + 44, TP[1] + 44, -1, -1],
          ].map(([x, y, dx, dy], i) => (
            <path
              key={i}
              d={`M ${x + dx * 16} ${y} H ${x} V ${y + dy * 16}`}
              fill="none"
              stroke="#E8A87C"
              strokeWidth={1.4}
              opacity={0.85}
            />
          ))}
          <line
            x1={TP[0] + 44}
            y1={TP[1] - 34}
            x2={TP[0] + 92}
            y2={TP[1] - 72}
            stroke="#E8A87C"
            strokeWidth={1}
            opacity={0.6}
          />
          <text
            x={TP[0] + 96}
            y={TP[1] - 80}
            fill="#E8A87C"
            fontFamily={MONO}
            fontSize={15}
            letterSpacing={2}
            opacity={0.9}
          >
            T-04 / 68M
          </text>
        </g>
      </svg>

      {SNOW.map((layer, li) => (
        <svg
          key={li}
          width={W}
          height={H}
          style={{ position: "absolute", inset: 0, opacity: snowOpacity }}
        >
          <g filter={layer.blur ? "url(#snowBlur)" : undefined}>
            {layer.items.map((f, i) => {
              const y = (f.y + frame * f.speed) % (H + 40);
              const x = f.x + Math.sin((frame + i * 17) / 40) * f.drift * 12;
              return (
                <circle
                  key={i}
                  cx={x}
                  cy={y}
                  r={f.r}
                  fill="#EAF2FF"
                  opacity={f.op}
                />
              );
            })}
          </g>
        </svg>
      ))}

      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(5,7,10,0.92) 0%, rgba(5,7,10,0.28) 26%, rgba(5,7,10,0) 52%, rgba(5,7,10,0.15) 70%, rgba(5,7,10,0.88) 100%)",
          pointerEvents: "none",
        }}
      />

      <div
        style={{
          position: "absolute",
          top: 926,
          left: 0,
          width: W,
          height: 2,
          display: "flex",
          justifyContent: "center",
          opacity: bootIn * bootOut,
        }}
      >
        <div
          style={{
            width: `${bootLine * 100}%`,
            height: 1,
            background:
              "linear-gradient(90deg, rgba(232,168,124,0), rgba(232,168,124,0.75), rgba(232,168,124,0))",
          }}
        />
      </div>
      <div
        style={{
          position: "absolute",
          top: 958,
          width: W,
          textAlign: "center",
          fontFamily: MONO,
          fontSize: 15,
          letterSpacing: 4,
          color: "#8FA3B0",
          opacity: 0.8 * bootIn * bootOut,
        }}
      >
        {typed}
        <span style={{ opacity: frame % 16 < 8 ? 1 : 0 }}>_</span>
      </div>

      <div
        style={{
          position: "absolute",
          top: 330 + titleShift,
          width: W,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          opacity: titleOp,
        }}
      >
        <div
          style={{
            fontFamily: MONO,
            fontSize: 16,
            letterSpacing: 8,
            color: "#93A6B3",
            marginBottom: 24,
            opacity: 0.85 * titleIn,
          }}
        >
          A WINTER STUDY
        </div>
        <div style={{ display: "flex", justifyContent: "center" }}>
          {TITLE_CHARS.map((c, i) => {
            const cp = p(frame, 40 + i * 4, 74 + i * 4);
            return (
              <span
                key={i}
                style={{
                  display: "inline-block",
                  overflow: "hidden",
                  paddingBottom: 10,
                }}
              >
                <span
                  style={{
                    display: "inline-block",
                    transform: `translateY(${(1 - cp) * 112}%)`,
                    fontFamily: SERIF,
                    fontSize: 96,
                    fontWeight: 400,
                    lineHeight: 1.05,
                    letterSpacing: "0.06em",
                    color: "#F2F4F5",
                    textShadow: "0 3px 30px rgba(0,0,0,0.55)",
                  }}
                >
                  {c}
                </span>
              </span>
            );
          })}
        </div>
        <div
          style={{
            marginTop: 24,
            width: 340 * p(frame, 66, 110),
            height: 1,
            background:
              "linear-gradient(90deg, rgba(255,255,255,0), rgba(232,168,124,0.9), rgba(255,255,255,0))",
          }}
        />
        <div
          style={{
            marginTop: 20,
            fontFamily: MONO,
            fontSize: 15,
            letterSpacing: 4,
            color: "#8FA3B0",
            opacity: 0.75 * p(frame, 76, 110),
          }}
        >
          36.19°N / 113.11°E
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          right: 64,
          top: 300,
          textAlign: "right",
          opacity: dataIn,
          transform: `translateY(${(1 - dataIn) * 20}px)`,
        }}
      >
        <div
          style={{
            fontFamily: MONO,
            fontSize: 92,
            fontWeight: 300,
            color: "#F2F4F5",
            lineHeight: 1,
            letterSpacing: 2,
          }}
        >
          {temp}°
        </div>
        <div
          style={{
            marginTop: 10,
            fontFamily: MONO,
            fontSize: 14,
            letterSpacing: 3,
            color: "#8FA3B0",
          }}
        >
          AIR / CELSIUS
        </div>
        <div
          style={{
            marginTop: 26,
            display: "flex",
            flexDirection: "column",
            gap: 8,
            alignItems: "flex-end",
          }}
        >
          {[
            ["SNOWFALL", "78%"],
            ["WIND", "NW 3.2M/S"],
          ].map(([k, v], i) => (
            <div
              key={i}
              style={{
                fontFamily: MONO,
                fontSize: 13,
                letterSpacing: 2,
                color: "#8FA3B0",
                opacity: 0.85,
              }}
            >
              {k} <span style={{ color: "#E8A87C" }}>{v}</span>
            </div>
          ))}
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          top: 536,
          width: W,
          textAlign: "center",
          opacity: bigPresence,
          transform: `translateY(${(1 - bigIn) * 26}px)`,
        }}
      >
        <div
          style={{
            fontFamily: SERIF,
            fontSize: 124,
            fontWeight: 400,
            lineHeight: 1.1,
            color: "#F5F2EC",
            letterSpacing: `${bigLS}em`,
            paddingLeft: bigLS * 124,
            whiteSpace: "nowrap",
            transform: `translateX(${glitch}px)`,
            textShadow: glitch
              ? "6px 0 rgba(232,168,124,0.45), -6px 0 rgba(120,170,200,0.35), 0 6px 30px rgba(0,0,0,0.6)"
              : "0 6px 30px rgba(0,0,0,0.6)",
          }}
        >
          天黑得早
        </div>
        <div
          style={{
            marginTop: 26,
            fontFamily: MONO,
            fontSize: 15,
            letterSpacing: 6,
            color: "#93A6B3",
            opacity: 0.85,
          }}
        >
          SUNSET 17:04
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          top: 620,
          width: W,
          textAlign: "center",
          opacity: lockOp,
          transform: `translateY(${(1 - lockIn) * 18}px)`,
        }}
      >
        <div
          style={{
            fontFamily: MONO,
            fontSize: 14,
            letterSpacing: 8,
            color: "#93A6B3",
            marginBottom: 22,
            opacity: 0.85,
          }}
        >
          A WINTER STUDY
        </div>
        <div
          style={{
            fontFamily: SERIF,
            fontSize: 84,
            fontWeight: 400,
            letterSpacing: "0.14em",
            paddingLeft: 12,
            color: "#F4F5F4",
            textShadow: "0 3px 26px rgba(0,0,0,0.65)",
          }}
        >
          长治的冬天
        </div>
        <div
          style={{
            margin: "28px auto 0",
            width: 300 * lockIn,
            height: 1,
            background:
              "linear-gradient(90deg, rgba(255,255,255,0), rgba(232,168,124,0.9), rgba(255,255,255,0))",
          }}
        />
        <div
          style={{
            marginTop: 22,
            fontFamily: MONO,
            fontSize: 14,
            letterSpacing: 4,
            color: "#A9B6C0",
          }}
        >
          2026.12.08 / CHANGZHI
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          left: 30,
          top: 262,
          writingMode: "vertical-rl",
          fontFamily: MONO,
          fontSize: 13,
          letterSpacing: 6,
          color: "#8FA3B0",
          opacity: 0.32 * p(frame, 100, 140),
        }}
      >
        SECTOR 04 / LOW-POLY STUDY
      </div>

      <div
        style={{
          position: "absolute",
          left: 64,
          bottom: 168,
          display: "flex",
          flexDirection: "column",
          gap: 14,
          opacity: p(frame, 112, 144),
        }}
      >
        {[
          ["VIS", "1.4KM", 0.55],
          ["SNOW", "78%", 0.78],
          ["ELEV", "950M", 0.42],
        ].map(([k, v, bar], i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span
              style={{
                fontFamily: MONO,
                fontSize: 12,
                letterSpacing: 3,
                color: "#8FA3B0",
                width: 46,
              }}
            >
              {k}
            </span>
            <div
              style={{
                width: 92,
                height: 2,
                background: "rgba(143,163,176,0.22)",
              }}
            >
              <div
                style={{
                  width: `${Number(bar) * 100}%`,
                  height: 2,
                  background: "#E8A87C",
                  opacity: 0.85,
                }}
              />
            </div>
            <span
              style={{
                fontFamily: MONO,
                fontSize: 12,
                letterSpacing: 2,
                color: "#B9C6D0",
              }}
            >
              {v}
            </span>
          </div>
        ))}
      </div>

      <div
        style={{
          position: "absolute",
          top: 66,
          left: 64,
          fontFamily: MONO,
          fontSize: 14,
          letterSpacing: 3,
          color: "#8FA3B0",
          opacity: 0.6 * p(frame, 14, 40) * (1 - p(frame, 288, 300)),
        }}
      >
        CHANGZHI / 36.19°N
      </div>

      <div
        style={{
          position: "absolute",
          top: 66,
          right: 64,
          display: "flex",
          alignItems: "center",
          gap: 10,
          opacity: 0.65 * p(frame, 14, 40) * (1 - p(frame, 288, 300)),
        }}
      >
        <div
          style={{
            width: 6,
            height: 6,
            borderRadius: "50%",
            background: "#E06A4E",
            opacity: frame % 30 < 18 ? 1 : 0.15,
          }}
        />
        <span
          style={{
            fontFamily: MONO,
            fontSize: 14,
            letterSpacing: 3,
            color: "#8FA3B0",
          }}
        >
          {tc}
        </span>
      </div>

      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <g fill="none" stroke="#8FA3B0" strokeWidth={1} opacity={0.3 * p(frame, 14, 46)}>
          <path d="M40 96 V40 H96" />
          <path d={`M${W - 40} 96 V40 H${W - 96}`} />
          <path d={`M40 ${H - 96} V${H - 40} H96`} />
          <path d={`M${W - 40} ${H - 96} V${H - 40} H${W - 96}`} />
        </g>
      </svg>

      <div
        style={{
          position: "absolute",
          bottom: 104,
          left: 64,
          right: 64,
          height: 1,
          background: "rgba(255,255,255,0.14)",
          opacity: 0.7 * p(frame, 16, 40),
        }}
      >
        <div
          style={{
            width: `${progress * 100}%`,
            height: 1,
            background: "#E8A87C",
            opacity: 0.9,
          }}
        />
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
          opacity={0.05}
          style={{ mixBlendMode: "overlay" }}
        />
      </svg>

      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at 50% 46%, transparent 44%, rgba(0,0,0,0.5) 100%)",
          pointerEvents: "none",
        }}
      />

      <AbsoluteFill
        style={{ background: "#000000", opacity: endFade, pointerEvents: "none" }}
      />

      <Audio src={staticFile("audio/city10.wav")} />
    </AbsoluteFill>
  );
};
