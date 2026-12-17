import {
  AbsoluteFill,
  useCurrentFrame,
  interpolate,
} from "remotion";

const W = 1080;
const H = 1920;
const DURATION = 24; // 0.8 秒 @30fps

export const SetCounter: React.FC<{ group: 1 | 2 }> = ({ group }) => {
  const frame = useCurrentFrame();

  const opacity = interpolate(
    frame,
    [0, 8, DURATION - 5, DURATION],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const lift = interpolate(frame, [0, 12], [10, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const lineScale = interpolate(frame, [4, 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ backgroundColor: "transparent" }}>
      <div
        style={{
          position: "absolute",
          top: 620,
          width: W,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          opacity,
          transform: `translateY(${lift}px)`,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            fontFamily:
              "'Microsoft YaHei','PingFang SC','Noto Sans SC',sans-serif",
            fontSize: 58,
            fontWeight: 300,
            letterSpacing: 26,
            color: "#F5F6F7",
            paddingLeft: 26,
          }}
        >
          <span>第</span>
          <span style={{ color: "#E8A87C", margin: "0 6px" }}>{group}</span>
          <span>组</span>
        </div>
        <div
          style={{
            marginTop: 26,
            width: 220 * lineScale,
            height: 1,
            background:
              "linear-gradient(90deg, rgba(255,255,255,0), rgba(232,168,124,0.85), rgba(255,255,255,0))",
          }}
        />
      </div>
    </AbsoluteFill>
  );
};