import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  OffthreadVideo,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";

const W = 1080;
const H = 1920;
const DURATION = 2712;

const SERIF = "'Noto Serif SC','Songti SC','SimSun',serif";
const SANS = "'Microsoft YaHei','PingFang SC','Noto Sans SC',sans-serif";
const MONO = "'Consolas','SF Mono','Menlo',monospace";

const EASE = Easing.bezier(0.16, 1, 0.3, 1);

const clampP = (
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

type Seg = { t: string; o?: boolean };
type Sub = { start: number; end: number; l1: Seg[]; l2: Seg[] };

const SUBS: Sub[] = [
  {
    start: 3.29,
    end: 5.75,
    l1: [{ t: "别人往家赶" }],
    l2: [{ t: "我往" }, { t: "健身房", o: true }, { t: "赶" }],
  },
  {
    start: 5.69,
    end: 9.95,
    l1: [{ t: "雪落在车上" }],
    l2: [{ t: "像一层" }, { t: "没写完", o: true }, { t: "的纸" }],
  },
  {
    start: 24.48,
    end: 27.35,
    l1: [{ t: "篮球不是玩玩" }],
    l2: [{ t: "今年我把" }, { t: "这张证", o: true }, { t: "拿下来了" }],
  },
  {
    start: 39.69,
    end: 42.75,
    l1: [{ t: "有些事" }],
    l2: [{ t: "只能自己跟自己" }, { t: "较劲", o: true }],
  },
  {
    start: 47.69,
    end: 51.15,
    l1: [{ t: "练完出来" }],
    l2: [{ t: "手是抖的", o: true }, { t: "，脑子是清的" }],
  },
  {
    start: 55.69,
    end: 59.35,
    l1: [{ t: "一杯咖啡，一段" }, { t: "夜路", o: true }],
    l2: [{ t: "一天就过去了一半" }],
  },
  {
    start: 65.69,
    end: 68.58,
    l1: [{ t: "剩下的" }],
    l2: [{ t: "是一碗面", o: true }, { t: "的事" }],
  },
  {
    start: 73.39,
    end: 76.25,
    l1: [{ t: "有人说" }],
    l2: [{ t: "小城市" }, { t: "没有机会", o: true }],
  },
  {
    start: 76.48,
    end: 79.55,
    l1: [{ t: "能把普通的一天过好" }],
    l2: [{ t: "本身就是", o: true }, { t: "机会" }],
  },
];

const CUTS = [8.8, 24.48, 29.48, 39.67, 47.67, 55.67, 65.67, 66.27, 68.77, 73.37, 83.67];

const Segments: React.FC<{ segs: Seg[] }> = ({ segs }) => (
  <>
    {segs.map((s, i) => (
      <span key={i} style={s.o ? { color: "#EBB08A" } : undefined}>
        {s.t}
      </span>
    ))}
  </>
);

const SubCard: React.FC<{ sub: Sub; frame: number }> = ({ sub, frame }) => {
  const f0 = Math.round(sub.start * 30);
  const f1 = Math.round(sub.end * 30);
  if (frame < f0 - 1 || frame > f1 + 1) return null;

  const out = interpolate(frame, [f1 - 7, f1], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const line = (segs: Seg[], delay: number) => {
    const p = interpolate(frame, [f0 + delay, f0 + delay + 8], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EASE,
    });
    return (
      <div style={{ overflow: "hidden", paddingBottom: 8 }}>
        <div
          style={{
            transform: `translateY(${(1 - p) * 62}%)`,
            opacity: p * out,
            fontFamily: SANS,
            fontSize: 41,
            fontWeight: 500,
            lineHeight: 1.35,
            letterSpacing: "0.06em",
            paddingLeft: "0.06em",
            color: "#F5F2EC",
            whiteSpace: "nowrap",
            textShadow:
              "0 2px 10px rgba(0,0,0,0.8), 0 0 26px rgba(0,0,0,0.5)",
            WebkitTextStroke: "0.6px rgba(0,0,0,0.3)",
          }}
        >
          <Segments segs={segs} />
        </div>
      </div>
    );
  };

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 292,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
      }}
    >
      {line(sub.l1, 0)}
      {line(sub.l2, 3)}
    </div>
  );
};

export const WinterFilm: React.FC = () => {
  const frame = useCurrentFrame();

  const hudIn = clampP(frame, 26, 52);
  const hudOut = clampP(frame, 2658, 2686);
  const hud = hudIn * (1 - hudOut);

  const titleIn = clampP(frame, 22, 66);
  const titleOut = clampP(frame, 88, 102);
  const titleOp = titleIn * (1 - titleOut);
  const titleY = interpolate(frame, [22, 66, 88, 102], [8, 0, 0, -4], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const subTitleIn = clampP(frame, 36, 66);
  const subTitleOut = clampP(frame, 88, 100);

  let lastCut = 0;
  for (const c of CUTS) if (frame >= c * 30) lastCut = c;
  const sinceCut = frame - lastCut * 30;
  const punch = 1 + 0.03 * Math.exp(-sinceCut / 3.6);

  let cutP = -1;
  for (const c of CUTS) {
    const d = frame - c * 30;
    if (d >= 0 && d <= 9) cutP = d / 9;
  }
  const flash = cutP >= 0 ? (1 - cutP) * 0.13 : 0;

  const endIn = clampP(frame, 2514, 2562);
  const endFade = clampP(frame, 2670, 2708);
  const progress = Math.min(1, frame / DURATION);

  return (
    <AbsoluteFill style={{ backgroundColor: "#050607", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${punch})` }}>
        <OffthreadVideo
          src={staticFile("video/base_v4.mp4")}
          muted
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </AbsoluteFill>

      <Audio src={staticFile("audio/final_audio.wav")} />

      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at 50% 42%, transparent 50%, rgba(0,0,0,0.34) 100%)",
          pointerEvents: "none",
        }}
      />

      {cutP >= 0 ? (
        <>
          <AbsoluteFill
            style={{
              background: "#FFE2C2",
              opacity: flash,
              mixBlendMode: "screen",
              pointerEvents: "none",
            }}
          />
          <div
            style={{
              position: "absolute",
              top: -320,
              left: -560,
              width: 460,
              height: 2560,
              background:
                "linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,231,204,0.85) 50%, rgba(255,255,255,0) 100%)",
              filter: "blur(38px)",
              transform: `translateX(${cutP * 1580}px) rotate(16deg)`,
              opacity: 0.15 * (1 - cutP),
              mixBlendMode: "screen",
              pointerEvents: "none",
            }}
          />
        </>
      ) : null}

      <div
        style={{
          position: "absolute",
          top: 620,
          width: W,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          opacity: titleOp,
          transform: `translateY(${titleY}px)`,
        }}
      >
        <div
          style={{
            fontFamily: MONO,
            fontSize: 15,
            letterSpacing: 7,
            color: "#D3DEE5",
            opacity: 0.8 * titleIn,
            marginBottom: 18,
          }}
        >
          A WINTER STORY
        </div>
        <div
          style={{
            fontFamily: SERIF,
            fontSize: 86,
            fontWeight: 400,
            letterSpacing: "0.16em",
            paddingLeft: "0.16em",
            color: "#F4F5F4",
            lineHeight: 1.1,
            textShadow:
              "0 3px 16px rgba(0,0,0,0.9), 0 0 46px rgba(0,0,0,0.55)",
            whiteSpace: "nowrap",
          }}
        >
          长治的冬天
        </div>
        <div
          style={{
            marginTop: 22,
            width: 300 * titleIn,
            height: 1,
            background:
              "linear-gradient(90deg, rgba(255,255,255,0), rgba(232,168,124,0.9), rgba(255,255,255,0))",
          }}
        />
        <div
          style={{
            marginTop: 20,
            fontFamily: SANS,
            fontSize: 28,
            fontWeight: 300,
            letterSpacing: "0.26em",
            paddingLeft: "0.26em",
            color: "#D4D9DC",
            opacity: 0.9 * subTitleIn * (1 - subTitleOut),
            textShadow: "0 2px 18px rgba(0,0,0,0.6)",
          }}
        >
          天黑得早
        </div>
      </div>

      {SUBS.map((s, i) => (
        <SubCard key={i} sub={s} frame={frame} />
      ))}

      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse 780px 470px at 50% 930px, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.34) 45%, rgba(0,0,0,0) 76%)",
          opacity: endIn * (1 - endFade),
          pointerEvents: "none",
        }}
      />

      <div
        style={{
          position: "absolute",
          top: 840,
          width: W,
          textAlign: "center",
          opacity: endIn * (1 - endFade),
          transform: `translateY(${(1 - endIn) * 18}px)`,
        }}
      >
        <div
          style={{
            fontFamily: SERIF,
            fontSize: 56,
            fontWeight: 400,
            letterSpacing: "0.13em",
            paddingLeft: "0.13em",
            color: "#F6F4EF",
            textShadow: "0 4px 26px rgba(0,0,0,0.7)",
            whiteSpace: "nowrap",
          }}
        >
          你的冬天怎么过？
        </div>
        <div
          style={{
            margin: "26px auto 0",
            width: 210 * endIn,
            height: 1,
            background:
              "linear-gradient(90deg, rgba(255,255,255,0), rgba(232,168,124,0.9), rgba(255,255,255,0))",
          }}
        />
        <div
          style={{
            marginTop: 22,
            fontFamily: MONO,
            fontSize: 15,
            letterSpacing: 4,
            color: "#DDE3E7",
            opacity: 0.95,
          }}
        >
          2026.12.08 / CHANGZHI
        </div>
      </div>

      <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: hud }}>
        <g fill="none" stroke="#C7D2D8" strokeWidth={1} opacity={0.28}>
          <path d="M40 96 V40 H96" />
          <path d={`M${W - 40} 96 V40 H${W - 96}`} />
          <path d={`M40 ${H - 96} V${H - 40} H96`} />
          <path d={`M${W - 40} ${H - 96} V${H - 40} H${W - 96}`} />
        </g>
      </svg>

      <div
        style={{
          position: "absolute",
          top: 66,
          left: 112,
          fontFamily: MONO,
          fontSize: 15,
          letterSpacing: 3,
          color: "#C7D2D8",
          opacity: 0.5 * hud,
        }}
      >
        CHANGZHI / 36.19°N
      </div>

      <div
        style={{
          position: "absolute",
          bottom: 86,
          left: 112,
          fontFamily: MONO,
          fontSize: 12,
          letterSpacing: 3,
          color: "#C7D2D8",
          opacity: 0.32 * hud,
        }}
      >
        2026.12.08
      </div>

      <div
        style={{
          position: "absolute",
          bottom: 62,
          left: 112,
          display: "flex",
          alignItems: "center",
          gap: 10,
          opacity: 0.45 * hud,
        }}
      >
        <div
          style={{
            width: 5,
            height: 5,
            borderRadius: "50%",
            background: "#E8A87C",
          }}
        />
        <div
          style={{
            fontFamily: MONO,
            fontSize: 15,
            letterSpacing: 3,
            color: "#C7D2D8",
          }}
        >
          POWERTIME / 06:40
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          bottom: 62,
          right: 112,
          fontFamily: MONO,
          fontSize: 15,
          letterSpacing: 3,
          color: "#C7D2D8",
          opacity: 0.45 * hud,
        }}
      >
        WINTER / 01
      </div>

      <div
        style={{
          position: "absolute",
          bottom: 158,
          left: 112,
          width: 856,
          height: 1,
          background: "rgba(255,255,255,0.16)",
          opacity: 0.6 * hud,
        }}
      >
        <div
          style={{
            width: `${progress * 100}%`,
            height: 1,
            background: "#E8A87C",
            opacity: 0.85,
          }}
        />
      </div>

      <AbsoluteFill
        style={{
          background: "#000000",
          opacity: endFade,
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};
