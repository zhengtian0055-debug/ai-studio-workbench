import {
  AbsoluteFill,
  useCurrentFrame,
  interpolate,
} from "remotion";

const W = 1080;
const H = 1920;
const DURATION = 90; // 3 秒 @30fps

// 柔和的夜路折线，不标地址
const POINTS: [number, number][] = [
  [150, 880],
  [330, 760],
  [520, 830],
  [700, 690],
  [930, 740],
];

const PATH = POINTS.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0]} ${p[1]}`).join(
  " "
);

export const RouteLine: React.FC = () => {
  const frame = useCurrentFrame();

  const draw = interpolate(frame, [6, 60], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fade = interpolate(
    frame,
    [0, 8, DURATION - 10, DURATION],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const dotOp = interpolate(frame, [55, 68], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ backgroundColor: "transparent" }}>
      <svg width={W} height={H}>
        <path
          d={PATH}
          fill="none"
          stroke="#FC4C02"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={1 - draw}
          opacity={0.92 * fade}
        />
        {[POINTS[0], POINTS[POINTS.length - 1]].map((p, i) => (
          <circle
            key={i}
            cx={p[0]}
            cy={p[1]}
            r={6}
            fill="#FC4C02"
            opacity={dotOp * fade}
          />
        ))}
      </svg>
    </AbsoluteFill>
  );
};