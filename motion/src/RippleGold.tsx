import { AbsoluteFill, useCurrentFrame, interpolate, Easing } from "remotion";

const W = 1080;
const H = 1920;
const CX = W / 2;
const CY = H / 2;
const DURATION = 90; // 3 秒 @30fps

const PARTICLE_COUNT = 28;
const particles = Array.from({ length: PARTICLE_COUNT }, (_, i) => {
  const angle = (i / PARTICLE_COUNT) * Math.PI * 2;
  const jitter = Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1);
  return { angle, jitter, speed: 0.85 + jitter * 0.4 };
});

const RING_DELAYS = [0, 7, 14];

export const RippleGold: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        {RING_DELAYS.map((delay, ri) => {
          const local = frame - delay;
          if (local < 0) return null;
          const p = interpolate(local, [0, 60], [0, 1], {
            extrapolateRight: "clamp",
            easing: Easing.out(Easing.cubic),
          });
          const radius = interpolate(p, [0, 1], [40, 860]);
          const opacity = interpolate(local, [0, 60], [0.85, 0], {
            extrapolateRight: "clamp",
          });
          const strokeW = interpolate(p, [0, 1], [4, 1]);
          return (
            <circle
              key={ri}
              cx={CX}
              cy={CY}
              r={radius}
              fill="none"
              stroke="#FFE14D"
              strokeWidth={strokeW}
              opacity={opacity}
            />
          );
        })}

        {particles.map((pt, i) => {
          const p = interpolate(frame, [0, DURATION], [0, 1], {
            extrapolateRight: "clamp",
            easing: Easing.out(Easing.quad),
          });
          const radius = 60 + p * 760 * pt.speed;
          const x = CX + Math.cos(pt.angle) * radius;
          const y = CY + Math.sin(pt.angle) * radius;
          const opacity = interpolate(frame, [0, DURATION], [0.9, 0], {
            extrapolateRight: "clamp",
          });
          const r = interpolate(p, [0, 1], [6, 2]);
          return <circle key={i} cx={x} cy={y} r={r} fill="#FFF3B0" opacity={opacity} />;
        })}

        <circle
          cx={CX}
          cy={CY}
          r={interpolate(frame, [0, 28], [30, 130], { extrapolateRight: "clamp" })}
          fill="url(#goldGlow)"
          opacity={interpolate(frame, [0, 28], [0.9, 0], { extrapolateRight: "clamp" })}
        />
        <defs>
          <radialGradient id="goldGlow">
            <stop offset="0%" stopColor="#FFFDF0" stopOpacity="0.95" />
            <stop offset="60%" stopColor="#FFE14D" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#FFE14D" stopOpacity="0" />
          </radialGradient>
        </defs>
      </svg>
    </AbsoluteFill>
  );
};
