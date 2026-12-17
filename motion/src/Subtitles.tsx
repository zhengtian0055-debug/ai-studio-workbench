import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import plan from "./subtitle-plan.json";

const FONT = '"Microsoft YaHei", "微软雅黑", "Microsoft YaHei UI", "SimHei", sans-serif';
const WHITE = "#FFFFFF";
const GOLD = "#FFE14D";

export const Subtitles: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const cue = plan.cues.find((c) => t >= c.start && t < c.end);
  if (!cue) {
    return <AbsoluteFill style={{ backgroundColor: "transparent" }} />;
  }

  const textStyle: React.CSSProperties = {
    fontFamily: FONT,
    fontWeight: 700,
    WebkitTextStroke: "3px #000000",
    paintOrder: "stroke fill",
  } as React.CSSProperties;

  return (
    <AbsoluteFill style={{ backgroundColor: "transparent" }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 300,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 12,
        }}
      >
        {cue.tokens.map((line, li) => (
          <div
            key={li}
            style={{
              display: "flex",
              justifyContent: "center",
              alignItems: "baseline",
              whiteSpace: "pre",
              lineHeight: "60px",
              maxWidth: 900,
              ...textStyle,
            }}
          >
            {line.map((tok, ti) => (
              <span
                key={ti}
                style={{
                  fontSize: tok.hl ? 54 : 48,
                  color: tok.hl ? GOLD : WHITE,
                }}
              >
                {tok.text}
              </span>
            ))}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
