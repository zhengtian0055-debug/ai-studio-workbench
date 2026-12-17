import React from "react";
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
  Easing,
} from "remotion";

const RidingDataCard: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  // 动画时长：总120帧，入场30帧/项，停顿20帧，淡出20帧
  const totalFrames = 120;
  const itemDuration = 30;
  const pauseDuration = 20;
  const fadeOutStart = totalFrames - 20;

  // 入场延迟：速度(0), 里程(30), 时长(60)
  const speedInStart = 0;
  const distanceInStart = 30;
  const durationInStart = 60;

  // 弹入动画（弹簧缓动）
  const getScale = (startFrame: number) => {
    const t = frame - startFrame;
    if (t < 0) return 0;
    if (t > itemDuration) return 1;
    return spring({
      frame: t,
      fps: 30,
      config: {
        damping: 20,
        stiffness: 200,
        mass: 1,
      },
    });
  };

  // 淡出动画
  const opacity = interpolate(frame, [fadeOutStart, totalFrames], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // 文案数据
  const speed = "32.8";
  const distance = "18.4";
  const time = "00:42:17";

  // 安全区偏移（竖屏居中，留白）
  const padding = 80;
  const cardWidth = width - padding * 2;
  const itemHeight = 120;
  const startY = height / 2 - (itemHeight * 3) / 2;

  return (
    <AbsoluteFill style={{ backgroundColor: "transparent" }}>
      {/* 卡片背景（透明底，仅描边与光晕） */}
      <div
        style={{
          position: "absolute",
          left: padding,
          top: startY - 40,
          width: cardWidth,
          height: itemHeight * 3 + 80,
          borderRadius: 24,
          boxShadow: `0 0 30px rgba(40, 200, 180, ${interpolate(frame, [0, fadeOutStart], [0.3, 0.1])})`,
          border: `2px solid rgba(40, 200, 180, ${interpolate(frame, [0, fadeOutStart], [0.7, 0.4])})`,
          opacity,
        }}
      />

      {/* 速度项 */}
      <div
        style={{
          position: "absolute",
          left: padding,
          top: startY,
          width: cardWidth,
          height: itemHeight,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          opacity,
        }}
      >
        <div
          style={{
            fontSize: 48,
            fontWeight: 700,
            color: "white",
            textShadow: `
              0 0 10px rgba(40, 200, 180, 0.7),
              0 0 20px rgba(40, 200, 180, 0.4)
            `,
            WebkitTextStroke: "2px rgba(40, 200, 180, 0.9)",
            transform: `scale(${getScale(speedInStart)})`,
            transition: "transform 0.1s",
          }}
        >
          {speed}
        </div>
        <div
          style={{
            marginTop: 8,
            fontSize: 24,
            color: "rgba(255, 255, 255, 0.8)",
            fontFamily: "system-ui, 'Microsoft YaHei', sans-serif",
          }}
        >
          km/h
        </div>
      </div>

      {/* 里程项 */}
      <div
        style={{
          position: "absolute",
          left: padding,
          top: startY + itemHeight,
          width: cardWidth,
          height: itemHeight,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          opacity,
        }}
      >
        <div
          style={{
            fontSize: 48,
            fontWeight: 700,
            color: "white",
            textShadow: `
              0 0 10px rgba(40, 200, 180, 0.7),
              0 0 20px rgba(40, 200, 180, 0.4)
            `,
            WebkitTextStroke: "2px rgba(40, 200, 180, 0.9)",
            transform: `scale(${getScale(distanceInStart)})`,
            transition: "transform 0.1s",
          }}
        >
          {distance}
        </div>
        <div
          style={{
            marginTop: 8,
            fontSize: 24,
            color: "rgba(255, 255, 255, 0.8)",
            fontFamily: "system-ui, 'Microsoft YaHei', sans-serif",
          }}
        >
          km
        </div>
      </div>

      {/* 时长项 */}
      <div
        style={{
          position: "absolute",
          left: padding,
          top: startY + itemHeight * 2,
          width: cardWidth,
          height: itemHeight,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          opacity,
        }}
      >
        <div
          style={{
            fontSize: 48,
            fontWeight: 700,
            color: "white",
            textShadow: `
              0 0 10px rgba(40, 200, 180, 0.7),
              0 0 20px rgba(40, 200, 180, 0.4)
            `,
            WebkitTextStroke: "2px rgba(40, 200, 180, 0.9)",
            transform: `scale(${getScale(durationInStart)})`,
            transition: "transform 0.1s",
          }}
        >
          {time}
        </div>
        <div
          style={{
            marginTop: 8,
            fontSize: 24,
            color: "rgba(255, 255, 255, 0.8)",
            fontFamily: "system-ui, 'Microsoft YaHei', sans-serif",
          }}
        >
          时分秒
        </div>
      </div>
    </AbsoluteFill>
  );
};

export default RidingDataCard;
