export const MOTION_GEN_ALLOWED_IMPORTS = new Set(["react", "remotion"]);

export function sanitizeGeneratedCode(raw) {
  let text = String(raw || "").replace(/^\uFEFF/, "").trim();
  const fence = /```(?:tsx|typescript|ts|jsx|javascript|js)?\s*\r?\n([\s\S]*?)```/i.exec(text);
  if (fence) {
    text = fence[1].trim();
  } else {
    const idx = text.search(/^\s*(?:import|export)\s/m);
    if (idx > 0) text = text.slice(idx).trim();
  }
  return text;
}

export function stripStringsAndComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/(^|[^:])\/\/[^\n]*/g, "$1 ")
    .replace(/`(?:\\.|[^`\\])*`/g, "``")
    .replace(/"(?:\\.|[^"\\])*"/g, '""')
    .replace(/'(?:\\.|[^'\\])*'/g, "''");
}

export function checkGeneratedCode(code) {
  if (!code || code.length < 40) return "代码过短，缺少完整组件";
  if (code.length > 40000) return "代码过长（超过 40000 字符）";
  const specs = [];
  for (const m of code.matchAll(/^\s*import\s+(?:type\s+)?[^;]*?from\s+["']([^"']+)["']/gm)) specs.push(m[1]);
  for (const m of code.matchAll(/^\s*import\s+["']([^"']+)["']/gm)) specs.push(m[1]);
  for (const s of specs) {
    if (!MOTION_GEN_ALLOWED_IMPORTS.has(s)) return `不允许导入模块 "${s}"（只允许 react 和 remotion）`;
  }
  if (!specs.includes("remotion")) return "组件必须从 remotion 导入动画 API（如 useCurrentFrame、interpolate）";
  if (!/export\s+default\s+/.test(code)) return "缺少 export default 默认导出";
  const scan = stripStringsAndComments(code);
  if (/\brequire\s*\(/.test(scan)) return "不允许使用 require";
  if (/\bimport\s*\(/.test(scan)) return "不允许动态 import()";
  if (/\beval\s*\(|\bnew\s+Function\s*\(/.test(scan)) return "不允许使用 eval 或 Function 构造器";
  const forbidden = scan.match(
    /\b(document|window|globalThis|process|fetch|XMLHttpRequest|WebSocket|localStorage|sessionStorage|staticFile|navigator|setInterval|setTimeout|requestAnimationFrame)\b/,
  );
  if (forbidden) return `不允许使用 ${forbidden[1]}（组件必须是纯 Remotion 帧驱动动效）`;
  if (/\b(transition|animation)\s*:/.test(scan)) return "不允许使用 CSS transition/animation，动画必须由帧号驱动";
  if (!/\buseCurrentFrame\s*\(/.test(scan)) return "组件必须使用 useCurrentFrame() 驱动动画";
  if (/https?:\/\//i.test(code)) return "组件不能引用外部网络资源";
  return null;
}
