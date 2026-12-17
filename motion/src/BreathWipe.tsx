import {
  AbsoluteFill,
  useCurrentFrame,
  interpolate,
  Easing,
} from "remotion";

const W = 1080;
const H = 1920;
const DURATION = 24; // 0.8 秒 @30fps

const PUFFS: {
  x: number;
  y: number;
  r0: number;
  r1: number;
  op: number;
  delay: number;
}[] = [
  { x: 540, y: 1420, r0: 120, r1: 900, op: 0.5, delay: 0 },
  { x: 420, y: 1300, r0: 70, r1: 560, op: 0.34, delay: 3 },
  { x: 670, y: 1320, r0: 90, r1: 660, op: 0.4, delay: 5 },
  { x: 540, y: 1500, r0: 170, r1: 1150, op: 0.3, delay: 2 },
];

export const BreathWipe: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ backgroundColor: "transparent" }}>
      <svg width={W} height={H}>
        <defs>
          <filter id="breathBlur" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="28" />
          </filter>
          <radialGradient id="vaporGrad">
            <stop offset="0%" stopColor="#f6f9ff" stopOpacity="0.92" />
            <stop offset="68%" stopColor="#e9f0fb" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#e9f0fb" stopOpacity="0" />
          </radialGradient>
        </defs>

        <g filter="url(#breathBlur)">
          {PUFFS.map((p, i) => {
            const local = frame - p.delay;
            if (local < 0) return null;
            const t = interpolate(local, [0, DURATION - p.delay], [0, 1], {
              extrapolateRight: "clamp",
              easing: Easing.inOut(Easing.cubic),
            });
            const r = interpolate(t, [0, 1], [p.r0, p.r1]);
            const opacity = interpolate(
              local,
              [0, 6, DURATION - 4, DURATION],
              [0, p.op, p.op, 0],
              {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }
            );
            const cy = interpolate(t, [0, 1], [p.y, p.y - 360]);
            return (
              <circle
                key={i}
                cx={p.x}
                cy={cy}
                r={r}
                fill="url(#vaporGrad)"
                opacity={opacity}
              />
            );
          })}
        </g>
      </svg>
    </AbsoluteFill>
  );
};