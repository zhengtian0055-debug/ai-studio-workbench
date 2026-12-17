import React from "react";

export type RobotExpr =
  | "happy"
  | "proud"
  | "working"
  | "scanning"
  | "director"
  | "confused"
  | "overload"
  | "petrified"
  | "reboot"
  | "resigned";

export const ROBOT_EXPRESSIONS: { id: RobotExpr; label: string }[] = [
  { id: "happy", label: "开心" },
  { id: "proud", label: "得意" },
  { id: "working", label: "认真工作" },
  { id: "scanning", label: "扫描分析" },
  { id: "director", label: "导演模式" },
  { id: "confused", label: "疑惑" },
  { id: "overload", label: "过载" },
  { id: "petrified", label: "石化" },
  { id: "reboot", label: "重启" },
  { id: "resigned", label: "认命工作" },
];

type Props = {
  expr: RobotExpr;
  frame: number;
  width?: number;
  height?: number;
  cap?: boolean;
  megaphone?: boolean;
  badge?: boolean;
  badgeOff?: number; // 0..1 badge falling off
  cards?: boolean; // holding a stack of photos
  boot?: number; // 0..1 boot progress for reboot
  stone?: boolean;
  style?: React.CSSProperties;
};

const ORANGE = "#FF8A3D";
const ORANGE_LIGHT = "#FFB27A";
const ORANGE_DEEP = "#D9601A";
const CREAM = "#F6F2E9";
const CREAM_SHADE = "#E9E2D4";
const INK = "#121722";
const EDGE = "#D3C9B6";
const BLUSH = "#FF9B6B";

function spiralPath(cx: number, cy: number, turns = 2.1, r0 = 2, r1 = 11): string {
  const steps = 52;
  let d = "";
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const ang = t * turns * Math.PI * 2;
    const r = r0 + (r1 - r0) * t;
    const x = cx + Math.cos(ang) * r;
    const y = cy + Math.sin(ang) * r;
    d += `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)} `;
  }
  return d;
}

const ARM_POSE: Record<RobotExpr, { l: number; r: number }> = {
  happy: { l: 138, r: -138 },
  proud: { l: 42, r: -42 },
  working: { l: 16, r: -74 },
  scanning: { l: 24, r: -24 },
  director: { l: 20, r: -112 },
  confused: { l: 26, r: -14 },
  overload: { l: 100, r: -96 },
  petrified: { l: 26, r: -26 },
  reboot: { l: 8, r: -8 },
  resigned: { l: 22, r: -22 },
};

export const Robot: React.FC<Props> = ({
  expr,
  frame,
  width = 300,
  height = 375,
  cap = false,
  megaphone = false,
  badge = true,
  badgeOff = 0,
  cards = false,
  boot = 0,
  stone = false,
  style,
}) => {
  const isStone = stone || expr === "petrified";
  const body = isStone ? "#A7A49C" : CREAM;
  const bodyEdge = isStone ? "#7C7A74" : EDGE;
  const armCol = isStone ? "#93908A" : CREAM_SHADE;
  const screen = isStone ? "#34363B" : INK;
  const eye = isStone ? "#D6D3CA" : ORANGE;
  const uid = React.useMemo(() => `rb${Math.random().toString(36).slice(2, 8)}`, []);

  const blink = expr === "working" || expr === "proud" || expr === "resigned" ? ((frame % 84) < 4 ? 0.16 : 1) : 1;
  let pose = ARM_POSE[expr];
  if (expr === "overload") {
    const w = Math.sin(frame * 0.9) * 14;
    pose = { l: 100 + w, r: -96 + w };
  }
  if (expr === "scanning") {
    pose = { l: 24 + Math.sin(frame * 0.25) * 3, r: -24 - Math.sin(frame * 0.25) * 3 };
  }
  if (expr === "resigned") {
    const s = Math.sin(frame * 0.12) * 3;
    pose = { l: 22 + s, r: -22 - s };
  }

  const bob = isStone
    ? 0
    : expr === "happy"
      ? Math.abs(Math.sin(frame * 0.28)) * 10
      : expr === "overload"
        ? Math.sin(frame * 1.3) * 3
        : expr === "proud"
          ? Math.abs(Math.sin(frame * 0.2)) * 5
          : Math.sin(frame * 0.12) * 3;
  const tilt = isStone ? 0 : expr === "confused" ? Math.sin(frame * 0.1) * 4 + 5 : expr === "resigned" ? 4 : expr === "proud" ? -3 : 0;
  const shakeX = expr === "overload" ? Math.sin(frame * 2.1) * 3 : 0;

  const badgeY = 186 + badgeOff * 88;
  const badgeRot = badgeOff * 26;

  const blush = () =>
    isStone ? null : (
      <g opacity={expr === "happy" || expr === "proud" ? 0.42 : expr === "resigned" ? 0.22 : 0.3}>
        <ellipse cx="78" cy="152" rx="8" ry="4.6" fill={BLUSH} />
        <ellipse cx="162" cy="152" rx="8" ry="4.6" fill={BLUSH} />
      </g>
    );

  const renderEyes = () => {
    if (expr === "reboot") return null;
    if (isStone || expr === "petrified") {
      return (
        <g>
          <rect x="88" y="128" width="18" height="16" rx="3.5" fill="none" stroke={eye} strokeWidth="4" />
          <rect x="134" y="128" width="18" height="16" rx="3.5" fill="none" stroke={eye} strokeWidth="4" />
          <path d="M113 159 Q120 156 127 159" fill="none" stroke={eye} strokeWidth="4" strokeLinecap="round" opacity="0.85" />
        </g>
      );
    }
    if (expr === "happy") {
      return (
        <g>
          <g fill="none" stroke={ORANGE} strokeWidth="8" strokeLinecap="round">
            <path d="M85 141 Q97 123 110 141" />
            <path d="M130 141 Q142 123 155 141" />
            <path d="M114 153 Q120 162 126 153 Q132 162 138 153" strokeWidth="5.5" />
          </g>
          <circle cx="74" cy="146" r="3" fill={ORANGE_LIGHT} opacity="0.8" />
          <circle cx="166" cy="146" r="3" fill={ORANGE_LIGHT} opacity="0.8" />
        </g>
      );
    }
    if (expr === "proud") {
      return (
        <g>
          <rect x="85" y="130" width="24" height="14" rx="6" fill={ORANGE} />
          <rect x="131" y="130" width="24" height="14" rx="6" fill={ORANGE} />
          <rect x="91" y="133" width="6" height="5" rx="2" fill="#FFE3CC" opacity="0.85" />
          <rect x="137" y="133" width="6" height="5" rx="2" fill="#FFE3CC" opacity="0.85" />
          <path d="M82 126 L112 129" stroke={ORANGE} strokeWidth="5" strokeLinecap="round" />
          <path d="M128 126 L158 129" stroke={ORANGE} strokeWidth="5" strokeLinecap="round" />
          <path d="M106 155 Q126 163 142 149" fill="none" stroke={ORANGE} strokeWidth="6" strokeLinecap="round" />
        </g>
      );
    }
    if (expr === "confused") {
      return (
        <g>
          <rect x="86" y="131" width="18" height={20 * blink} rx="7" fill={ORANGE} />
          <circle cx="144" cy="137" r="12" fill="none" stroke={ORANGE} strokeWidth="6" />
          <circle cx="144" cy="137" r="4" fill={ORANGE} />
          <path d="M109 158 Q116 152 122 158 Q128 163 134 157 Q139 153 145 157" fill="none" stroke={ORANGE} strokeWidth="5" strokeLinecap="round" />
        </g>
      );
    }
    if (expr === "overload") {
      return (
        <g>
          <g fill="none" stroke={ORANGE} strokeWidth="5.5" strokeLinecap="round">
            <path d={spiralPath(99, 137, 2.2, 2, 11)} transform={`rotate(${(frame * 14) % 360} 99 137)`} />
            <path d={spiralPath(142, 137, 2.2, 2, 11)} transform={`rotate(${(-frame * 14) % 360} 142 137)`} />
            <path d="M103 159 L110 152 L117 159 L124 152 L131 159 L138 152 L143 158" strokeWidth="4.5" />
          </g>
          <rect x="78" y="121" width="12" height="4" rx="2" fill="#FFD166" opacity={0.45 + 0.45 * Math.sin(frame * 0.9)} />
          <rect x="152" y="149" width="14" height="4" rx="2" fill="#FFD166" opacity={0.45 + 0.45 * Math.cos(frame * 0.9)} />
        </g>
      );
    }
    if (expr === "scanning") {
      const sx = 82 + ((frame * 3.2) % 1) * 78;
      return (
        <g>
          <rect x="84" y="126" width="26" height="22" rx="6" fill="none" stroke={ORANGE} strokeWidth="5" />
          <rect x="132" y="126" width="26" height="22" rx="6" fill="none" stroke={ORANGE} strokeWidth="5" />
          <rect x="92" y="133" width="10" height="8" rx="2.5" fill={ORANGE} />
          <rect x="140" y="133" width="10" height="8" rx="2.5" fill={ORANGE} />
          <rect x={sx} y="116" width="4" height="42" rx="2" fill="#5EEAD4" opacity="0.9" />
          <rect x={sx - 14} y="121" width="32" height="32" rx="6" fill="#5EEAD4" opacity="0.12" />
          <path d="M110 158 H130" stroke={ORANGE} strokeWidth="5" strokeLinecap="round" />
        </g>
      );
    }
    if (expr === "resigned") {
      return (
        <g>
          <rect x="86" y="132" width="22" height={22 * blink} rx="7" fill={ORANGE} />
          <rect x="132" y="132" width="22" height={22 * blink} rx="7" fill={ORANGE} />
          <rect x="80" y="123" width="34" height="12" rx="4" fill={screen} />
          <rect x="126" y="123" width="34" height="12" rx="4" fill={screen} />
          <circle cx="97" cy="143" r="3.2" fill={screen} opacity="0.55" />
          <circle cx="143" cy="143" r="3.2" fill={screen} opacity="0.55" />
          <path d="M112 159 H128" stroke={ORANGE} strokeWidth="5" strokeLinecap="round" />
        </g>
      );
    }
    // working / director / default
    return (
      <g>
        <rect x="87" y={131 + (20 - 20 * blink) / 2} width="21" height={20 * blink} rx="7" fill={ORANGE} />
        <rect x="132" y={131 + (20 - 20 * blink) / 2} width="21" height={20 * blink} rx="7" fill={ORANGE} />
        <rect x="92" y="134" width="5.5" height="6.5" rx="2.5" fill="#FFE6D0" opacity="0.92" />
        <rect x="137" y="134" width="5.5" height="6.5" rx="2.5" fill="#FFE6D0" opacity="0.92" />
        <path
          d={expr === "director" ? "M110 155 Q121 164 132 156 Q136 153 140 155" : "M113 158 H127"}
          stroke={ORANGE}
          strokeWidth="5"
          strokeLinecap="round"
          fill="none"
        />
      </g>
    );
  };

  const renderReboot = () => {
    const p = Math.max(0, Math.min(1, boot));
    const dots = Math.floor((frame / 6) % 4);
    return (
      <g>
        <text x="120" y="139" textAnchor="middle" fontSize="19" fontFamily="Consolas, monospace" fontWeight="700" fill={ORANGE}>
          {"REBOOT" + ".".repeat(dots)}
        </text>
        <rect x="82" y="148" width="76" height="9" rx="4.5" fill="#2A303A" />
        <rect x="82" y="148" width={Math.max(6, 76 * p)} height="9" rx="4.5" fill={p > 0.8 ? "#5EEAD4" : ORANGE} />
        <circle cx="120" cy="118" r="2.4" fill="#5EEAD4" opacity={0.4 + 0.5 * Math.sin(frame * 0.5)} />
      </g>
    );
  };

  return (
    <svg
      viewBox="0 0 240 300"
      width={width}
      height={height}
      style={{ display: "block", overflow: "visible", transform: `translate(${shakeX}px, ${-bob}px) rotate(${tilt}deg)`, transformOrigin: "50% 92%", ...style }}
      aria-label={`机器人小剪 ${expr}`}
    >
      <defs>
        <radialGradient id={`${uid}-body`} cx="36%" cy="24%" r="86%">
          <stop offset="0%" stopColor={isStone ? "#B9B6AE" : "#FFFFFF"} />
          <stop offset="46%" stopColor={body} />
          <stop offset="100%" stopColor={isStone ? "#8F8C85" : "#EBE4D7"} />
        </radialGradient>
        <linearGradient id={`${uid}-screen`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={isStone ? "#3F4146" : "#1B2230"} />
          <stop offset="100%" stopColor={isStone ? "#2B2D31" : "#0A0E15"} />
        </linearGradient>
        <radialGradient id={`${uid}-orb`} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor={isStone ? "#C9C6BE" : "#FFC79E"} />
          <stop offset="45%" stopColor={isStone ? "#96938C" : ORANGE} />
          <stop offset="100%" stopColor={isStone ? "#77746E" : ORANGE_DEEP} />
        </radialGradient>
        <radialGradient id={`${uid}-shadow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#1B2A46" stopOpacity={isStone ? 0.34 : 0.24} />
          <stop offset="70%" stopColor="#1B2A46" stopOpacity={isStone ? 0.16 : 0.1} />
          <stop offset="100%" stopColor="#1B2A46" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* ground shadow */}
      <ellipse cx="120" cy="278" rx={isStone ? 76 : 70 - bob * 0.8} ry="13" fill={`url(#${uid}-shadow)`} />

      {/* antenna */}
      <line x1="120" y1="52" x2="120" y2="86" stroke={bodyEdge} strokeWidth="6" strokeLinecap="round" />
      <circle cx="120" cy="42" r="12.5" fill={`url(#${uid}-orb)`} />
      {!isStone && <ellipse cx="115.5" cy="37.5" rx="4" ry="3" fill="#FFF0E0" opacity="0.9" />}
      {expr === "reboot" && <circle cx="120" cy="42" r="17" fill={ORANGE} opacity={0.2 + 0.35 * Math.abs(Math.sin(frame * 0.3))} />}
      {expr === "overload" && <circle cx="120" cy="42" r="18" fill="#FFD166" opacity={0.25 + 0.25 * Math.sin(frame * 0.8)} />}

      {/* legs & shoes */}
      <rect x="86" y="222" width="26" height="34" rx="11" fill={armCol} stroke={bodyEdge} strokeWidth="3" />
      <rect x="128" y="222" width="26" height="34" rx="11" fill={armCol} stroke={bodyEdge} strokeWidth="3" />
      <rect x="74" y="247" width="42" height="23" rx="11.5" fill={isStone ? "#8F8C85" : "#E3DCCF"} stroke={bodyEdge} strokeWidth="3" />
      <rect x="124" y="247" width="42" height="23" rx="11.5" fill={isStone ? "#8F8C85" : "#E3DCCF"} stroke={bodyEdge} strokeWidth="3" />
      {!isStone && (
        <>
          <path d="M82 254 Q90 250 98 253" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.7" />
          <path d="M132 254 Q140 250 148 253" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.7" />
        </>
      )}

      {/* arms (behind body) */}
      <g transform={`translate(54 160) rotate(${pose.l})`}>
        <rect x="-13" y="-2" width="26" height="58" rx="13" fill={armCol} stroke={bodyEdge} strokeWidth="3" />
        <circle cx="0" cy="48" r="11.5" fill={body} stroke={bodyEdge} strokeWidth="3" />
        <path d="M-4 52 Q0 56 4 52" fill="none" stroke={bodyEdge} strokeWidth="2.6" strokeLinecap="round" />
      </g>
      <g transform={`translate(186 160) rotate(${pose.r})`}>
        <rect x="-13" y="-2" width="26" height="58" rx="13" fill={armCol} stroke={bodyEdge} strokeWidth="3" />
        <circle cx="0" cy="48" r="11.5" fill={body} stroke={bodyEdge} strokeWidth="3" />
        <path d="M-4 52 Q0 56 4 52" fill="none" stroke={bodyEdge} strokeWidth="2.6" strokeLinecap="round" />
        {megaphone && (
          <g transform="translate(-8 46) rotate(-64)">
            <polygon points="0,0 14,-16 54,-30 54,30 14,16 0,12" fill={isStone ? "#8E8C85" : ORANGE} stroke={isStone ? "#6F6D67" : ORANGE_DEEP} strokeWidth="3" strokeLinejoin="round" />
            <rect x="52" y="-36" width="10" height="72" rx="5" fill={isStone ? "#A3A099" : "#FFE0C7"} stroke={isStone ? "#6F6D67" : ORANGE_DEEP} strokeWidth="3" />
            <rect x="8" y="10" width="14" height="22" rx="5" fill={isStone ? "#77756F" : "#2B3442"} />
          </g>
        )}
      </g>

      {/* body */}
      <rect x="42" y="78" width="156" height="158" rx="60" fill={`url(#${uid}-body)`} stroke={bodyEdge} strokeWidth="4" />
      <path d="M64 106 Q70 92 88 87" fill="none" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" opacity={isStone ? 0.22 : 0.85} />
      <path d="M162 214 Q182 204 186 176" fill="none" stroke={isStone ? "#84817B" : "#E0D8C8"} strokeWidth="5" strokeLinecap="round" opacity="0.75" />

      {/* cap */}
      {cap && (
        <g>
          <path d="M60 92 Q64 44 120 42 Q176 44 180 92 Z" fill="#2B4C8C" stroke="#17305E" strokeWidth="4" />
          <path d="M68 85 Q120 71 172 85" fill="none" stroke={ORANGE} strokeWidth="7" strokeLinecap="round" />
          <path d="M150 87 Q208 78 226 97 Q192 104 148 95 Z" fill="#1F3A6E" stroke="#17305E" strokeWidth="4" />
          <circle cx="120" cy="51" r="7" fill={ORANGE} />
        </g>
      )}

      {/* face screen */}
      {!isStone && <rect x="64" y="100" width="112" height="76" rx="26" fill="#FF8A3D" opacity="0.1" />}
      <rect x="68" y="104" width="104" height="68" rx="23" fill={`url(#${uid}-screen)`} stroke={isStone ? "#5A5C61" : "#2D3544"} strokeWidth="3" />
      <path d="M80 112 Q92 107 106 107" fill="none" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" opacity={isStone ? 0.12 : 0.2} />
      {blush()}
      {expr === "reboot" ? renderReboot() : renderEyes()}

      {/* chest play badge */}
      <rect x="103" y="190" width="34" height="26" rx="8" fill={isStone ? "#7B7973" : ORANGE} />
      <rect x="103" y="190" width="34" height="26" rx="8" fill="none" stroke={isStone ? "#64625D" : ORANGE_DEEP} strokeWidth="1.5" opacity="0.55" />
      <polygon points="116,196 116,210 128,203" fill={isStone ? "#4C4C4A" : "#FFFFFF"} />

      {/* lanyard badge */}
      {badge && badgeOff < 0.98 && (
        <g transform={`translate(0 ${badgeOff * 60}) rotate(${badgeRot} 168 176)`} opacity={1 - badgeOff * 0.85}>
          <path d="M120 150 L152 176 L120 186 L88 176 Z" fill="none" stroke={isStone ? "#77756F" : "#4A5C7A"} strokeWidth="3" strokeLinejoin="round" />
          <rect x="138" y="170" width="58" height="42" rx="8" fill={isStone ? "#A8A59E" : "#FFFDF8"} stroke={isStone ? "#77756F" : "#D7CFBF"} strokeWidth="3" transform="rotate(-6 167 191)" />
          <rect x="145" y="178" width="44" height="7" rx="3.5" fill={isStone ? "#77756F" : ORANGE} transform="rotate(-6 167 191)" />
          <rect x="145" y="191" width="30" height="5" rx="2.5" fill={isStone ? "#77756F" : "#95A3B8"} transform="rotate(-6 167 191)" />
          <rect x="145" y="200" width="22" height="5" rx="2.5" fill={isStone ? "#77756F" : "#C2CBD9"} transform="rotate(-6 167 191)" />
        </g>
      )}

      {/* cracked stone overlay */}
      {isStone && (
        <g fill="none" stroke="#5B5953" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M74 96 L90 112 L82 128 L96 146 L88 164" />
          <path d="M168 108 L156 126 L170 142 L160 162 L172 180" />
          <path d="M112 206 L120 218 L110 232 L122 246" />
          <path d="M90 112 L104 108" />
          <path d="M156 126 L144 120" />
          <path d="M70 140 L78 144" />
        </g>
      )}

      {/* sweat / stress marks */}
      {expr === "confused" && (
        <g>
          <text x="204" y="72" fontSize="52" fontWeight="800" fontFamily="'Microsoft YaHei', 'Noto Sans SC', sans-serif" fill={ORANGE} opacity={0.72 + 0.26 * Math.sin(frame * 0.25)}>
            ?
          </text>
          <path d="M54 92 q -10 16 0 22 q 10 -6 0 -22" fill="#7DD3FC" opacity="0.9" />
        </g>
      )}
      {expr === "overload" && (
        <g stroke={ORANGE} strokeWidth="5" strokeLinecap="round" opacity="0.85">
          <path d="M42 78 L28 66" />
          <path d="M36 96 L18 94" />
          <path d="M198 78 L212 66" />
          <path d="M204 96 L222 94" />
        </g>
      )}
      {expr === "resigned" && (
        <g>
          <path d="M52 104 q -10 15 0 21 q 10 -6 0 -21" fill="#7DD3FC" opacity="0.9" />
          <text x="196" y="64" fontSize="26" fontWeight="700" fontFamily="'Microsoft YaHei', sans-serif" fill="#8B97AA" opacity={0.6 + 0.3 * Math.sin(frame * 0.15)}>
            唉
          </text>
        </g>
      )}

      {/* photo cards held by resigned robot */}
      {cards && (
        <g>
          <g transform="rotate(-10 120 232)">
            <rect x="82" y="214" width="46" height="40" rx="5" fill="#FFFDF8" stroke="#D7CFBF" strokeWidth="2.5" />
            <rect x="87" y="219" width="36" height="22" rx="2" fill="#8FA3B5" />
            <rect x="87" y="245" width="24" height="4" rx="2" fill="#C2CBD9" />
          </g>
          <g transform="rotate(8 138 232)">
            <rect x="116" y="218" width="46" height="40" rx="5" fill="#FFFDF8" stroke="#D7CFBF" strokeWidth="2.5" />
            <rect x="121" y="223" width="36" height="22" rx="2" fill="#D7B48F" />
            <rect x="121" y="249" width="20" height="4" rx="2" fill="#C2CBD9" />
          </g>
        </g>
      )}
    </svg>
  );
};

export default Robot;