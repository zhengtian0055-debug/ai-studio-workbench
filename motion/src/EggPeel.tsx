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
const DURATION = 75;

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

const CX = 540;
const CY = 850;

const EGG =
  "M540 548 C 618 548, 684 626, 716 736 C 746 840, 752 968, 706 1064 C 670 1138, 608 1160, 540 1160 C 472 1160, 410 1138, 374 1064 C 328 968, 334 840, 364 736 C 396 626, 462 548, 540 548 Z";

const CRACK: [number, number][] = [
  [540, 548],
  [533, 592],
  [546, 634],
  [531, 678],
  [545, 720],
  [529, 764],
  [543, 806],
  [527, 850],
  [541, 892],
  [526, 936],
  [539, 978],
  [530, 1022],
  [544, 1064],
  [535, 1108],
  [540, 1152],
];

const CRACK_D = CRACK.map((pt, i) => `${i === 0 ? "M" : "L"} ${pt[0]} ${pt[1]}`).join(" ");
const CRACK_BODY = CRACK.slice(1, -1)
  .map((pt) => `L ${pt[0]} ${pt[1]}`)
  .join(" ");

const BRANCHES = [
  "M533 620 L 502 648 L 490 688",
  "M543 700 L 568 728 L 574 758",
  "M529 792 L 564 818 L 576 854",
  "M541 900 L 506 932 L 496 968",
  "M530 982 L 558 1012 L 566 1046",
];

const LEFT_MASK = `M 0 0 H ${CX} V 548 ${CRACK_BODY} L ${CX} 1152 V 1920 H 0 Z`;
const RIGHT_MASK = `M ${W} 0 H ${CX} V 548 ${CRACK_BODY} L ${CX} 1152 V 1920 H ${W} Z`;

const rand = (seed: number) => {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

const SPECKS = Array.from({ length: 16 }, (_, i) => {
  const ang = rand(i + 1) * Math.PI * 2;
  const rad = 0.25 + rand(i + 31) * 0.62;
  return {
    x: CX + Math.cos(ang) * 170 * rad,
    y: 860 + Math.sin(ang) * 245 * rad,
    rx: 2 + rand(i + 61) * 5,
    ry: 1.2 + rand(i + 91) * 3,
    o: 0.1 + rand(i + 121) * 0.16,
  };
});

const STEAM = [
  { x: 490, y: 760, s: 150, delay: 20 },
  { x: 540, y: 720, s: 210, delay: 24 },
  { x: 600, y: 780, s: 140, delay: 22 },
  { x: 515, y: 860, s: 180, delay: 28 },
  { x: 580, y: 880, s: 120, delay: 26 },
];

const MOTES = Array.from({ length: 14 }, (_, i) => ({
  x: 180 + rand(i + 11) * 720,
  y: 380 + rand(i + 41) * 900,
  r: 1.2 + rand(i + 71) * 2.6,
  sp: 0.25 + rand(i + 101) * 0.7,
  op: 0.15 + rand(i + 131) * 0.35,
}));

export const EggPeel: React.FC = () => {
  const frame = useCurrentFrame();

  const zoom = interpolate(frame, [0, DURATION], [1.0, 1.06], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const crackDraw = p(frame, 1, 10);
  const split = p(frame, 10, 24, EASE_IO);
  const fall = p(frame, 18, 38, Easing.in(Easing.quad));
  const shellOpacity = 1 - p(frame, 32, 44);

  const lx = -26 * split - 210 * fall;
  const ly = 4 * split + 380 * fall;
  const lr = -6 * split - 26 * fall;
  const rx = 26 * split + 210 * fall;
  const ry = 4 * split + 380 * fall;
  const rr = 6 * split + 26 * fall;
  const lsx = 1 - 0.16 * split;
  const rsx = 1 - 0.16 * split;

  const whiteIn = p(frame, 7, 18);
  const flash = p(frame, 10, 13) * (1 - p(frame, 13, 24));
  const steamOp = p(frame, 16, 30) * (1 - p(frame, 60, 75));
  const arcIn = p(frame, 12, 30) * (1 - p(frame, 58, 72));
  const sweep = p(frame, 22, 46);
  const motesOp = p(frame, 6, 24) * (1 - p(frame, 58, 75));

  return (
    <AbsoluteFill style={{ backgroundColor: "#100A06", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${zoom})`, transformOrigin: "540px 850px" }}>
        <Img
          src={staticFile("img/egg_hand_bg.jpg")}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            filter: "blur(22px) brightness(0.5) saturate(0.82)",
            transform: "scale(1.14)",
          }}
        />

        <AbsoluteFill
          style={{
            background:
              "radial-gradient(ellipse 620px 760px at 50% 44%, rgba(255,206,150,0.22), transparent 70%), linear-gradient(180deg, rgba(16,10,6,0.55) 0%, rgba(16,10,6,0.08) 38%, rgba(16,10,6,0.72) 100%)",
          }}
        />

        <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
          <defs>
            <linearGradient id="shell" x1="0.15" y1="0.05" x2="0.85" y2="0.95">
              <stop offset="0" stopColor="#FCF2DE" />
              <stop offset="0.42" stopColor="#E9D4AF" />
              <stop offset="1" stopColor="#B08B5F" />
            </linearGradient>
            <radialGradient id="shellLight" cx="0.33" cy="0.22" r="0.72">
              <stop offset="0" stopColor="#FFFDF6" stopOpacity="0.95" />
              <stop offset="0.5" stopColor="#FFF6E3" stopOpacity="0.18" />
              <stop offset="1" stopColor="#FFF6E3" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="white" x1="0.2" y1="0.05" x2="0.8" y2="0.95">
              <stop offset="0" stopColor="#FFFEFB" />
              <stop offset="0.5" stopColor="#FDF8EC" />
              <stop offset="1" stopColor="#DFCEB1" />
            </linearGradient>
            <linearGradient id="whiteShade" x1="0" y1="0.35" x2="0" y2="1">
              <stop offset="0" stopColor="#C9AE86" stopOpacity="0" />
              <stop offset="1" stopColor="#AE8C5E" stopOpacity="0.42" />
            </linearGradient>
            <linearGradient id="shellShade" x1="0" y1="0.4" x2="0" y2="1">
              <stop offset="0" stopColor="#8A6238" stopOpacity="0" />
              <stop offset="1" stopColor="#6E4A28" stopOpacity="0.5" />
            </linearGradient>
            <radialGradient id="whiteLight" cx="0.34" cy="0.2" r="0.62">
              <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.68" />
              <stop offset="0.6" stopColor="#FFFFFF" stopOpacity="0.1" />
              <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="contact" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#000000" stopOpacity="0.5" />
              <stop offset="1" stopColor="#000000" stopOpacity="0" />
            </radialGradient>
            <filter id="soft" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="12" />
            </filter>
            <filter id="soft6" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="5" />
            </filter>
            <clipPath id="eggClip">
              <path d={EGG} />
            </clipPath>
            <mask id="leftMask">
              <path d={LEFT_MASK} fill="#FFFFFF" />
            </mask>
            <mask id="rightMask">
              <path d={RIGHT_MASK} fill="#FFFFFF" />
            </mask>
            <linearGradient id="sheen" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.55" />
              <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
          </defs>

          <ellipse cx={CX} cy={1158} rx={205} ry={34} fill="url(#contact)" />

          <g opacity={motesOp}>
            {MOTES.map((m, i) => (
              <circle
                key={i}
                cx={m.x + Math.sin((frame + i * 23) / 30) * 12}
                cy={(m.y - frame * m.sp + 260) % 260 + 330}
                r={m.r}
                fill="#FFE9C8"
                opacity={m.op}
              />
            ))}
          </g>

          <circle
            cx={CX}
            cy={860}
            r={318}
            fill="none"
            stroke="#E7C89B"
            strokeWidth={1}
            strokeDasharray="2 12"
            opacity={0.32 * arcIn}
            transform={`rotate(${frame * 0.35} ${CX} 860)`}
          />
          <circle
            cx={CX}
            cy={860}
            r={352}
            fill="none"
            stroke="#E7C89B"
            strokeWidth={1}
            opacity={0.1 * arcIn}
          />

          <g opacity={whiteIn}>
            <path d={EGG} fill="url(#white)" />
            <path d={EGG} fill="url(#whiteShade)" />
            <path d={EGG} fill="url(#whiteLight)" />
            <ellipse
              cx={470}
              cy={790}
              rx={62}
              ry={150}
              fill="#FFFFFF"
              opacity={0.28}
              transform={`rotate(-16 470 790)`}
              filter="url(#soft)"
            />
            <path
              d={EGG}
              fill="none"
              stroke="#FFFDF6"
              strokeWidth={2.5}
              opacity={0.5}
            />
          </g>

          <g mask="url(#leftMask)" opacity={shellOpacity}>
            <g
              transform={`translate(${CX} ${CY}) translate(${lx} ${ly}) rotate(${lr}) scale(${lsx} 1) translate(${-CX} ${-CY})`}
            >
              <path d={EGG} fill="url(#shell)" />
              <path d={EGG} fill="url(#shellShade)" />
              <path d={EGG} fill="url(#shellLight)" />
              <g clipPath="url(#eggClip)">
                {SPECKS.map((s, i) => (
                  <ellipse
                    key={i}
                    cx={s.x}
                    cy={s.y}
                    rx={s.rx}
                    ry={s.ry}
                    fill="#9C7648"
                    opacity={s.o}
                  />
                ))}
                <ellipse cx={640} cy={1090} rx={170} ry={90} fill="#7A5530" opacity={0.18} filter="url(#soft)" />
                {BRANCHES.map((b, i) => (
                  <path
                    key={i}
                    d={b}
                    fill="none"
                    stroke="#6D4A2C"
                    strokeWidth={1.8}
                    strokeLinecap="round"
                    opacity={0.5 * (1 - p(frame, 20, 32))}
                  />
                ))}
              </g>
              <path d={CRACK_D} fill="none" stroke="#C9A472" strokeWidth={14} opacity={0.95} />
              <path d={CRACK_D} fill="none" stroke="#8E683D" strokeWidth={8} opacity={0.8} />
              <path d={CRACK_D} fill="none" stroke="#E8D2AC" strokeWidth={1.4} opacity={0.45} transform="translate(2 0)" />
            </g>
          </g>

          <g mask="url(#rightMask)" opacity={shellOpacity}>
            <g
              transform={`translate(${CX} ${CY}) translate(${rx} ${ry}) rotate(${rr}) scale(${rsx} 1) translate(${-CX} ${-CY})`}
            >
              <path d={EGG} fill="url(#shell)" />
              <path d={EGG} fill="url(#shellShade)" />
              <path d={EGG} fill="url(#shellLight)" />
              <g clipPath="url(#eggClip)">
                {SPECKS.map((s, i) => (
                  <ellipse
                    key={i}
                    cx={s.x}
                    cy={s.y}
                    rx={s.rx}
                    ry={s.ry}
                    fill="#9C7648"
                    opacity={s.o}
                  />
                ))}
                <ellipse cx={640} cy={1090} rx={170} ry={90} fill="#7A5530" opacity={0.18} filter="url(#soft)" />
                {BRANCHES.map((b, i) => (
                  <path
                    key={i}
                    d={b}
                    fill="none"
                    stroke="#6D4A2C"
                    strokeWidth={1.8}
                    strokeLinecap="round"
                    opacity={0.5 * (1 - p(frame, 20, 32))}
                  />
                ))}
              </g>
              <path d={CRACK_D} fill="none" stroke="#C9A472" strokeWidth={14} opacity={0.95} />
              <path d={CRACK_D} fill="none" stroke="#8E683D" strokeWidth={8} opacity={0.8} />
              <path d={CRACK_D} fill="none" stroke="#E8D2AC" strokeWidth={1.4} opacity={0.45} transform="translate(2 0)" />
            </g>
          </g>

          <g opacity={crackDraw * (1 - p(frame, 24, 34))}>
            <path
              d={CRACK_D}
              fill="none"
              stroke="#3E2917"
              strokeWidth={3}
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={1 - crackDraw}
            />
          </g>

          <g clipPath="url(#eggClip)" opacity={0.22 * (1 - p(frame, 56, 70))}>
            <rect
              x={300 + 900 * sweep}
              y={500}
              width={90}
              height={700}
              fill="url(#sheen)"
              transform="rotate(14 540 860)"
            />
          </g>

          <g opacity={flash}>
            <circle cx={CX} cy={858} r={230} fill="#FFE7BC" opacity={0.5} filter="url(#soft)" />
          </g>
        </svg>

        {STEAM.map((s, i) => {
          const local = frame - s.delay;
          if (local < 0) return null;
          const t = interpolate(local, [0, 42], [0, 1], {
            extrapolateRight: "clamp",
            easing: EASE_IO,
          });
          const op = interpolate(local, [0, 8, 26, 42], [0, 0.3, 0.2, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: s.x - s.s / 2,
                top: s.y - s.s / 2 - 90 * t,
                width: s.s * (1 + 0.55 * t),
                height: s.s * (1 + 0.55 * t),
                borderRadius: "50%",
                background:
                  "radial-gradient(circle, rgba(255,246,229,0.5) 0%, rgba(255,246,229,0.16) 46%, rgba(255,246,229,0) 70%)",
                filter: "blur(18px)",
                opacity: op * steamOp,
                mixBlendMode: "screen",
              }}
            />
          );
        })}
      </AbsoluteFill>

      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at 50% 44%, transparent 38%, rgba(0,0,0,0.58) 100%)",
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};
