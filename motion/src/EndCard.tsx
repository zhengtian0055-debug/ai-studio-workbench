import {
  AbsoluteFill,
  useCurrentFrame,
  interpolate,
} from "remotion";

const W = 1080;
const H = 1920;
const DURATION = 60; // 2 秒 @30fps

export const EndCard: React.FC = () => {
  const frame = useCurrentFrame();

  const titleOp = interpolate(frame, [0, 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const subOp = interpolate(frame, [10, 24], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const lineGrow = interpolate(frame, [8, 28], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        background:
          "linear-gradient(180deg, #101418 0%, #0B0E12 55%, #07090C 100%)",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 700,
          width: W,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <div
          style={{
            fontFamily: "'Noto Serif SC','Songti SC','SimSun',serif",
            fontSize: 64,
            fontWeight: 400,
            letterSpacing: 14,
            color: "#EDEFF1",
            paddingLeft: 14,
            opacity: titleOp,
          }}
        >
          长治的冬天
        </div>
        <div
          style={{
            marginTop: 24,
            width: 260 * lineGrow,
            height: 1,
            background:
              "linear-gradient(90deg, rgba(255,255,255,0), rgba(232,168,124,0.8), rgba(255,255,255,0))",
          }}
        />
        <div
          style={{
            marginTop: 34,
            fontFamily:
              "'Microsoft YaHei','PingFang SC','Noto Sans SC',sans-serif",
            fontSize: 38,
            fontWeight: 300,
            letterSpacing: 8,
            color: "#C9CDD2",
            paddingLeft: 8,
            opacity: subOp,
          }}
        >
          你的冬天怎么过？
        </div>
      </div>
    </AbsoluteFill>
  );
};