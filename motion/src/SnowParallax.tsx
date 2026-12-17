import {
  AbsoluteFill,
  Img,
  staticFile,
  useCurrentFrame,
  interpolate,
  Easing,
} from "remotion";

const W = 1080;
const H = 1920;
const DURATION = 75; // 2.5 秒 @30fps

function rand(seed: number): number {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

type Flake = {
  x: number;
  y: number;
  r: number;
  speed: number;
  drift: number;
  op: number;
};

function makeFlakes(
  count: number,
  seedBase: number,
  rMin: number,
  rMax: number,
  spMin: number,
  spMax: number
): Flake[] {
  return Array.from({ length: count }, (_, i) => ({
    x: rand(seedBase + i) * W,
    y: rand(seedBase + i + 99) * (H + 60) - 30,
    r: rMin + rand(seedBase + i + 7) * (rMax - rMin),
    speed: spMin + rand(seedBase + i + 21) * (spMax - spMin),
    drift: (rand(seedBase + i + 33) - 0.5) * 2,
    op: 0.35 + rand(seedBase + i + 47) * 0.5,
  }));
}

const LAYERS: {
  flakes: Flake[];
  blur: number;
  color: string;
}[] = [
  { flakes: makeFlakes(48, 1, 1.4, 3.0, 12, 24), blur: 0, color: "#ffffff" },
  { flakes: makeFlakes(30, 100, 3.2, 6.0, 28, 48), blur: 1.2, color: "#f4f8ff" },
  { flakes: makeFlakes(14, 200, 7.0, 13.0, 52, 86), blur: 3.2, color: "#eef3fb" },
];

export const SnowParallax: React.FC = () => {
  const frame = useCurrentFrame();

  const scale = interpolate(frame, [0, DURATION], [1.0, 1.05], {
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  const ty = interpolate(frame, [0, DURATION], [0, -16], {
    extrapolateRight: "clamp",
  });
  const glowOpacity = 0.5 + 0.12 * Math.sin(frame / 8.5);

  return (
    <AbsoluteFill style={{ backgroundColor: "transparent" }}>
      <AbsoluteFill
        style={{
          transform: `scale(${scale}) translateY(${ty}px)`,
          transformOrigin: "50% 42%",
        }}
      >
        <Img
          src={staticFile("img/night6117.jpg")}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </AbsoluteFill>

      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <radialGradient id="lampGlow">
            <stop offset="0%" stopColor="#ffe9b8" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#ffe9b8" stopOpacity="0" />
          </radialGradient>
          <filter id="softBlur">
            <feGaussianBlur stdDeviation="2.4" />
          </filter>
        </defs>

        <ellipse
          cx={690}
          cy={560}
          rx={150}
          ry={220}
          fill="url(#lampGlow)"
          opacity={glowOpacity}
        />

        {LAYERS.map((layer, li) =>
          layer.flakes.map((f, i) => {
            const y = (f.y + frame * f.speed) % (H + 40);
            const x = f.x + Math.sin((frame + i * 11) / 18) * f.drift * 6;
            return (
              <circle
                key={`${li}-${i}`}
                cx={x}
                cy={y}
                r={f.r}
                fill={layer.color}
                opacity={f.op}
                filter={layer.blur > 0 ? "url(#softBlur)" : undefined}
              />
            );
          })
        )}
      </svg>
    </AbsoluteFill>
  );
};