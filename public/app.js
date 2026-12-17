const STAGE_ICONS = {
  materials:
    '<path d="M4 7a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M12 10v6m0 0-2.4-2.4M12 16l2.4-2.4"/>',
  analysis:
    '<path d="M4 19V9m5 10V5m5 14v-8m5 8V8"/><path d="M3 21h18"/>',
  storyboard:
    '<rect x="3" y="5" width="7" height="14" rx="1.6"/><rect x="14" y="5" width="7" height="6" rx="1.6"/><rect x="14" y="13" width="7" height="6" rx="1.6"/>',
  motion:
    '<rect x="3" y="5" width="18" height="14" rx="2.4"/><path d="m10 9 5 3-5 3z"/>',
  production:
    '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3z"/>',
  audio:
    '<path d="M4 10v4m4-8v12m4-15v18m4-13v8m4-5v2"/>',
  delivery:
    '<path d="M12 3v12m0 0-4-4m4 4 4-4"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
  promo:
    '<path d="M4 6h16v12H4z"/><path d="M4 10h16M9 6v12"/><path d="M13 14.5v-3l3 1.5z"/>',
};

const STAGES = [
  {
    id: "materials",
    num: "01",
    group: "workspace",
    title: "素材导入",
    navTitle: "素材导入",
    desc: "直接拖入照片或视频，自动读取文件信息并生成缩略图。原始素材只读，不会被修改。",
    phase: "第三阶段 · 已接入",
  },
  {
    id: "analysis",
    num: "02",
    group: "workspace",
    title: "AI 素材分析",
    navTitle: "AI 素材分析",
    desc: "调用视觉模型分析素材内容、场景、主体、画面质量与精彩片段，并给出素材评分；缺失字段明确标注。",
    phase: "第四阶段 · 已接入",
  },
  {
    id: "storyboard",
    num: "03",
    group: "workspace",
    title: "智能分镜",
    navTitle: "智能分镜",
    desc: "像剪辑软件一样工作：上方是素材库、播放器和镜头属性，下方时间线可以拖动排序、拖动两端裁剪、拖播放头预览。",
    phase: "第四阶段 · 已接入",
  },
  {
    id: "motion",
    num: "04",
    group: "workspace",
    title: "动画制作",
    navTitle: "动画制作",
    desc: "复用现有 Remotion 工程，选择已有动画或由 AI 生成新组件，并在工作台实时预览。",
    phase: "第五阶段 · 已接入",
  },
  {
    id: "production",
    num: "05",
    group: "workspace",
    title: "视频合成",
    navTitle: "视频合成",
    desc: "使用 FFmpeg 完成素材裁剪、视频拼接、动画合成、字幕处理、画面比例调整和渲染。",
    phase: "第六阶段 · 已接入",
  },
  {
    id: "audio",
    num: "06",
    group: "workspace",
    title: "音频控制",
    navTitle: "音频控制",
    desc: "默认不自动添加背景音乐。最终音频由你自己选择和处理，并保留独立音轨方便后续进入剪映调整。",
    phase: "第六阶段 · 已接入",
  },
  {
    id: "delivery",
    num: "07",
    group: "workspace",
    title: "最终交付",
    navTitle: "最终交付",
    desc: "视频交付中心：预览最终成片与规格，下载成片、字幕、音频和工程文件，支持重新渲染与打开输出目录。",
    phase: "第七阶段 · 已接入",
  },
  {
    id: "promo",
    num: "08",
    group: "creative",
    title: "宣传片工坊",
    navTitle: "宣传片工坊",
    desc: "查看与编辑工作台宣传片的脚本、字幕与发布材料，预览真实界面录制成片，并录制真人旁白替换配音。",
    phase: "第八阶段 · 已接入",
  },
];

const $ = (sel, root = document) => root.querySelector(sel);

const state = {
  meta: null,
  integrations: null,
  projects: [],
  project: null,
  view: "stage",
  newAspect: "9:16",
  busy: false,
  sidebarCollapsed: false,
  runtime: null,
};

const promoState = {
  data: null,
  loading: false,
  loadFailed: false,
  loadedPid: null,
  loadedAt: 0,
  error: "",
  busy: "",
  tab: "script",
  voiceLineId: null,
  recording: false,
  recError: "",
  recorder: null,
  recChunks: [],
  recStartAt: 0,
  recElapsed: 0,
  recTimer: null,
  recBlobUrl: null,
  recBlob: null,
  savingVoice: false,
  dirty: false,
  draftCues: null,
  draftEntry: null,
  draftCopy: null,
  renderNote: "",
  pollTimer: null,
};

const materialsState = {
  type: "all",
  mark: "all",
  duration: "all",
  query: "",
  selectedId: null,
  import: { running: false, total: 0, done: 0, ok: 0, dup: 0, fail: 0, current: "", logs: [] },
};

const analysisState = { running: false, total: 0, done: 0, ok: 0, fail: 0, currentId: null, currentName: "" };
const storyboardState = {
  generating: false,
  selectedShotId: null,
  applying: false,
  playhead: 0,
  playing: false,
  muted: false,
  pps: 70,
  snap: true,
  binFilter: "all",
  history: [],
  future: [],
  drag: null,
  mediaKey: "",
  replaceOpen: false,
};
const motionState = {
  catalog: null,
  loading: false,
  loadFailed: false,
  error: "",
  group: "all",
  selectedId: null,
  bg: "checker",
  reloadKey: 0,
  prompt: "",
  durationSeconds: 4,
  size: "1080x1920",
  generating: false,
  genError: "",
  speed: 1,
  frame: 0,
  playing: false,
  previewFor: null,
  previewInfo: null,
  scrubHoldUntil: 0,
  markerNote: "",
};

const MP_SPEEDS = [0.5, 1, 1.5, 2];
const MP_BG_LABEL = { checker: "棋盘格", black: "黑底", light: "浅底" };
const MP_ICON = {
  play: `<svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><path d="M5 3.2 L16.5 10 L5 16.8 Z" fill="currentColor"/></svg>`,
  pause: `<svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><rect x="4.5" y="3.5" width="4" height="13" rx="1.2" fill="currentColor"/><rect x="11.5" y="3.5" width="4" height="13" rx="1.2" fill="currentColor"/></svg>`,
  back: `<svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><path d="M15.5 4.2 L7.5 10 L15.5 15.8 Z" fill="currentColor"/><rect x="4" y="4" width="2.2" height="12" rx="1" fill="currentColor"/></svg>`,
  fwd: `<svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><path d="M4.5 4.2 L12.5 10 L4.5 15.8 Z" fill="currentColor"/><rect x="13.8" y="4" width="2.2" height="12" rx="1" fill="currentColor"/></svg>`,
};

const MOTION_AE_CHIPS = [
  { label: "电影感标题", text: "电影感标题：镜头缓推，大标题逐字上浮入场并由模糊转清晰，一条高光扫过文字，副标题延迟淡入，结尾缓慢缩小淡出" },
  { label: "数据看板", text: "数据看板：半透明玻璃卡片从下方弹入，数字滚动计数到目标值，进度条与迷你折线图依次生长，青绿色描边与柔光" },
  { label: "粒子光效", text: "粒子光效：发光粒子从中心向外扩散并带拖尾，光斑缓缓漂移，中心文字带霓虹光晕淡入" },
  { label: "胶片颗粒", text: "胶片颗粒：画面叠加细颗粒噪点与轻微色散，文字带呼吸式轻微浮动，暖色漏光从侧边扫过" },
  { label: "路径描边", text: "路径描边：一条发光线条沿路线动态绘制，起点出现定位标记，沿途弹出地名标签，结尾整体淡出" },
  { label: "3D 视差", text: "3D 视差：多层背景以不同速度缓慢位移形成景深，前景主体轻微悬浮旋转并投下动态阴影" },
  { label: "逐字动效", text: "逐字动效：每个字依次从下方弹入并带轻微回弹，关键词放大变色并加下划线，最后整体淡出" },
  { label: "冲击变焦", text: "冲击变焦：画面快速推近并轻微震动后定格，大字带描边砸入画面，随后光效扩散淡出" },
];

const MOTION_PRESETS = [
  { label: "骑行数据卡片", text: "透明底骑行数据卡片：速度、里程、时长三个数字依次弹入，青绿色霓虹描边与轻微光晕，结尾整体淡出" },
  { label: "标题入场", text: "透明底标题入场：『长治 · 漳泽湖』大字从下方滑入，金色渐变与细描边，副标题小字延迟淡入，最后缓慢放大淡出" },
  { label: "下划线强调", text: "透明底强调动效：一条发光横线从中心向两侧展开，随后下方出现简洁的英文小标题，适合叠加在字幕下方" },
];

const productionState = {
  initFor: null,
  burnSubtitles: true,
  overlayAnimation: false,
  animationOpacity: 1,
  starting: false,
  startError: "",
  previewKey: "final",
};
let productionPollTimer = null;

const audioState = {
  data: null,
  loading: false,
  loadFailed: false,
  error: "",
  uploading: false,
  uploadError: "",
  mixing: false,
  mixError: "",
};

const deliveryState = {
  info: null,
  loading: false,
  loadFailed: false,
  loadedPid: null,
  loadedAt: null,
  error: "",
  busyAction: "",
  actionError: "",
  lastActionNote: "",
};

let douyinData = null;
let douyinLoading = false;
let douyinError = "";

const pendingUploads = [];
let uploadRunning = false;

function resetMaterialsFilters() {
  materialsState.type = "all";
  materialsState.mark = "all";
  materialsState.duration = "all";
  materialsState.query = "";
  materialsState.selectedId = null;
}

function esc(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function fmtTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

function shortTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
}

let toastTimer = null;
function toast(message, isError = false) {
  const el = $("#toast");
  el.textContent = message;
  el.classList.toggle("err", isError);
  el.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add("hidden"), 3200);
}

function setSaveState(text, cls = "") {
  const el = $("#saveIndicator");
  el.textContent = text;
  el.className = `save-indicator ${cls}`.trim();
}

async function api(path, { method = "GET", body } = {}) {
  const opts = { method, headers: {} };
  if (body !== undefined) {
    opts.headers["Content-Type"] = "application/json";
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(path, opts);
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    throw new Error(data?.error || `请求失败（${res.status}）`);
  }
  return data;
}

function stageDef(id) {
  return STAGES.find((s) => s.id === id) || STAGES[0];
}

/* ---------------- render: topbar & nav ---------------- */

function renderProjectSelect() {
  const select = $("#projectSelect");
  if (!state.projects.length) {
    select.innerHTML = `<option value="">暂无项目</option>`;
    select.disabled = true;
    return;
  }
  select.disabled = false;
  select.innerHTML = state.projects
    .map(
      (p) =>
        `<option value="${esc(p.id)}" ${state.project && p.id === state.project.id ? "selected" : ""}>${esc(p.name)}</option>`,
    )
    .join("");
}

function navIconSvg(id) {
  return `<svg class="nav-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${STAGE_ICONS[id] || ""}</svg>`;
}

function renderNav() {
  const activeStage = state.view === "stage" && state.project ? state.project.stage : null;
  const groups = [
    { id: "workspace", label: "工作空间" },
    { id: "creative", label: "创意工具" },
  ];
  $("#stageNav").innerHTML = groups
    .map((g) => {
      const items = STAGES.filter((s) => s.group === g.id);
      if (!items.length) return "";
      return `<div class="nav-group">
        <p class="nav-group-title">${g.label}</p>
        ${items
          .map(
            (s) => `
          <button type="button" class="nav-item ${activeStage === s.id ? "active" : ""}" data-stage="${s.id}" title="${esc(s.title)}">
            ${navIconSvg(s.id)}
            <span class="nav-num">${s.num}</span>
            <span class="nav-title">${esc(s.navTitle || s.title)}</span>
          </button>`,
          )
          .join("")}
      </div>`;
    })
    .join("");

  const douyinBtn = $("#douyinNavBtn");
  douyinBtn.classList.toggle("active", state.view === "douyin");
  const dy = state.integrations?.douyin;
  $("#douyinDot").className = `dot ${dy?.connected ? "dot-green" : "dot-red"}`;
  $("#douyinNavText").textContent = dy?.connected ? "已连接" : "未连接";
}

/* ---------------- theme / sidebar / runtime ---------------- */

function applyTheme(theme) {
  const t = theme === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = t;
  localStorage.setItem("workbench:theme", t);
  const btn = $("#themeToggleBtn");
  if (btn) {
    btn.title = t === "dark" ? "切换到蓝白主题" : "切换到深色主题";
    btn.innerHTML =
      t === "dark"
        ? '<svg viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>'
        : '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>';
  }
}

function applySidebarCollapsed(collapsed) {
  state.sidebarCollapsed = Boolean(collapsed);
  document.body.classList.toggle("sidebar-collapsed", state.sidebarCollapsed);
  localStorage.setItem("workbench:sidebarCollapsed", state.sidebarCollapsed ? "1" : "0");
  const btn = $("#sidebarToggle");
  if (btn) {
    const textEl = btn.querySelector(".sidebar-toggle-text");
    if (textEl) textEl.textContent = state.sidebarCollapsed ? "展开侧边栏" : "收起侧边栏";
    btn.setAttribute("aria-expanded", state.sidebarCollapsed ? "false" : "true");
  }
}

async function refreshRuntimeStatus() {
  const pill = $("#runtimePill");
  const text = $("#runtimeText");
  if (!pill || !text) return;
  try {
    const data = await api("/api/system/status");
    state.runtime = data;
    const ok = Boolean(data.ok);
    pill.className = `runtime-pill ${ok ? "ok" : "err"}`;
    pill.querySelector(".dot").className = `dot ${ok ? "dot-green" : "dot-red"}`;
    text.textContent = ok ? `本地服务正常 · ${data.ffmpeg ? "FFmpeg 就绪" : "FFmpeg 未检测到"}` : "服务状态异常";
    pill.title = `版本 ${data.version || "—"} · Node ${data.node || "—"} · FFmpeg ${data.ffmpeg ? "可用" : "不可用"} · Python ${data.python ? "可用" : "不可用"} · Remotion ${data.remotion?.version || "—"} · 运行 ${data.uptimeSec || 0}s`;
  } catch (err) {
    pill.className = "runtime-pill err";
    pill.querySelector(".dot").className = "dot dot-red";
    text.textContent = "本地服务连接异常";
    pill.title = err.message || "无法连接本地服务";
  }
}

/* ---------------- render: stages ---------------- */

function fmtBytes(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / 1024 / 1024).toFixed(2)} MB`;
  return `${(n / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

function fmtFps(fps) {
  if (fps === null || fps === undefined) return "—";
  const n = Number(fps);
  if (!Number.isFinite(n)) return "—";
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 1000) / 1000);
}

function fmtDurShort(seconds) {
  if (seconds === null || seconds === undefined) return "—";
  const s = Math.max(0, Math.round(Number(seconds) || 0));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

function fmtDurLong(seconds) {
  if (seconds === null || seconds === undefined) return "—";
  const n = Number(seconds) || 0;
  return `${n.toFixed(2)} 秒（${fmtDurShort(n)}）`;
}

const ASSET_STATUS_LABEL = { normal: "未标记", pending: "待选", excluded: "排除" };

function getSelectedAsset(p) {
  if (!p || !materialsState.selectedId) return null;
  return (p.assets || []).find((a) => a.id === materialsState.selectedId) || null;
}

function assetMatches(a) {
  if (materialsState.type !== "all" && a.kind !== materialsState.type) return false;
  if (materialsState.mark === "favorite" && !a.favorite) return false;
  if (materialsState.mark === "pending" && a.status !== "pending") return false;
  if (materialsState.mark === "excluded" && a.status !== "excluded") return false;
  const dur = Number(a.duration);
  if (materialsState.duration === "short" && !(a.kind === "video" && dur <= 15)) return false;
  if (materialsState.duration === "mid" && !(a.kind === "video" && dur > 15 && dur <= 60)) return false;
  if (materialsState.duration === "long" && !(a.kind === "video" && dur > 60)) return false;
  if (materialsState.duration === "image" && a.kind !== "image") return false;
  const q = materialsState.query.trim().toLowerCase();
  if (q && !String(a.filename).toLowerCase().includes(q) && !String(a.id).includes(q)) return false;
  return true;
}

function computeAssetCounts(p) {
  const list = p?.assets || [];
  return {
    all: list.length,
    favorite: list.filter((a) => a.favorite).length,
    pending: list.filter((a) => a.status === "pending").length,
    excluded: list.filter((a) => a.status === "excluded").length,
    image: list.filter((a) => a.kind === "image").length,
    video: list.filter((a) => a.kind === "video").length,
    short: list.filter((a) => a.kind === "video" && Number(a.duration) <= 15).length,
    mid: list.filter((a) => a.kind === "video" && Number(a.duration) > 15 && Number(a.duration) <= 60).length,
    long: list.filter((a) => a.kind === "video" && Number(a.duration) > 60).length,
  };
}

function filterButton(dim, value, label, count) {
  const active = materialsState[dim] === value;
  return `<button type="button" class="filter-btn ${active ? "active" : ""}" data-filter-dim="${dim}" data-filter-value="${value}">
    <span class="filter-name">${label}</span><span class="filter-count">${count}</span></button>`;
}

function filterPanelInner(p) {
  const c = computeAssetCounts(p);
  return `
    <h3 class="panel-title">筛选</h3>
    <label class="search-box">
      <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
      <input id="assetSearch" type="search" placeholder="搜索文件名" value="${esc(materialsState.query)}" autocomplete="off" />
    </label>
    <div class="filter-group">
      <p class="filter-title">标记</p>
      ${filterButton("mark", "all", "全部素材", c.all)}
      ${filterButton("mark", "favorite", "收藏", c.favorite)}
      ${filterButton("mark", "pending", "待选", c.pending)}
      ${filterButton("mark", "excluded", "排除", c.excluded)}
    </div>
    <div class="filter-group">
      <p class="filter-title">类型</p>
      ${filterButton("type", "all", "全部类型", c.all)}
      ${filterButton("type", "image", "图片", c.image)}
      ${filterButton("type", "video", "视频", c.video)}
    </div>
    <div class="filter-group">
      <p class="filter-title">时长</p>
      ${filterButton("duration", "all", "全部时长", c.all)}
      ${filterButton("duration", "short", "15 秒以内", c.short)}
      ${filterButton("duration", "mid", "15–60 秒", c.mid)}
      ${filterButton("duration", "long", "60 秒以上", c.long)}
      ${filterButton("duration", "image", "无时长（图片）", c.image)}
    </div>`;
}

function gridHtml(p) {
  const pid = p.id;
  const all = p.assets || [];
  if (!all.length) {
    return `<div class="grid-empty"><strong>还没有素材</strong><p>把照片或视频拖到这里，或者点击上方「选择文件」。</p></div>`;
  }
  const list = all.filter(assetMatches);
  if (!list.length) {
    return `<div class="grid-empty"><strong>没有符合条件的素材</strong><p>调整左侧筛选条件或清空搜索关键词。</p></div>`;
  }
  return list
    .map((a) => {
      const isVideo = a.kind === "video";
      const selected = a.id === materialsState.selectedId;
      const statusFlag =
        a.status === "pending"
          ? `<span class="status-flag pending">待选</span>`
          : a.status === "excluded"
            ? `<span class="status-flag excluded">排除</span>`
            : "";
      return `
      <article class="asset-card ${selected ? "selected" : ""} ${a.status === "excluded" ? "is-excluded" : ""}" data-asset-id="${esc(a.id)}" tabindex="0" role="button" aria-label="查看素材 ${esc(a.filename)}">
        <div class="thumb-wrap">
          <img class="thumb-img" src="/api/projects/${pid}/assets/${esc(a.id)}/thumb" alt="" loading="lazy" draggable="false" />
          <span class="kind-chip">${isVideo ? "视频" : "图片"}</span>
          ${isVideo ? `<span class="dur-badge">▶ ${esc(fmtDurShort(a.duration))}</span>` : ""}
          <button type="button" class="fav-btn ${a.favorite ? "on" : ""}" data-fav="${esc(a.id)}" title="${a.favorite ? "取消收藏" : "收藏"}" aria-label="${a.favorite ? "取消收藏" : "收藏"}">${a.favorite ? "♥" : "♡"}</button>
          ${statusFlag}
        </div>
        <div class="card-info">
          <div class="file-name" title="${esc(a.filename)}">${esc(a.filename)}</div>
          <div class="file-meta">
            <span>${a.width}×${a.height}</span>
            ${isVideo ? `<span>${esc(fmtFps(a.fps))}fps</span>` : ""}
            <span>${esc(fmtBytes(a.size))}</span>
          </div>
        </div>
      </article>`;
    })
    .join("");
}

function gridCountText(p) {
  const all = (p.assets || []).length;
  const shown = (p.assets || []).filter(assetMatches).length;
  return `显示 ${shown} / ${all} 个素材`;
}

function detailHtml(p) {
  const a = getSelectedAsset(p);
  if (!a) {
    return `<div class="detail-empty"><div class="detail-empty-icon">◫</div><strong>素材详情</strong><p>点击网格中的素材，查看文件信息并预览原片。</p></div>`;
  }
  const pid = p.id;
  const isVideo = a.kind === "video";
  const liveVideo = !isVideo && a.liveVideoId ? (p.assets || []).find((x) => x.id === a.liveVideoId) : null;
  const liveImage = isVideo && a.liveImageId ? (p.assets || []).find((x) => x.id === a.liveImageId) : null;
  const previewMedia = liveVideo
    ? `<video class="preview-media" src="/api/projects/${pid}/assets/${liveVideo.id}/file" poster="/api/projects/${pid}/assets/${a.id}/thumb" controls loop muted autoplay playsinline preload="metadata"></video>`
    : isVideo
      ? `<video class="preview-media" src="/api/projects/${pid}/assets/${a.id}/file" controls preload="metadata" playsinline></video>`
      : `<img class="preview-media" src="/api/projects/${pid}/assets/${a.id}/preview" alt="${esc(a.filename)}" />`;
  const audioText = isVideo
    ? a.audio
      ? `${a.audio.codec}${a.audio.codecLong ? `（${a.audio.codecLong}）` : ""} · ${a.audio.sampleRate || "—"} Hz · ${a.audio.channels || "—"} 声道${a.audio.channelLayout ? `（${a.audio.channelLayout}）` : ""}${a.audio.bitRate ? ` · ${Math.round(a.audio.bitRate / 1000)} kbps` : ""}`
      : "无音轨"
    : "";
  const videoRows = isVideo
    ? `
      <dt>时长</dt><dd>${esc(fmtDurLong(a.duration))}</dd>
      <dt>帧率</dt><dd>${esc(fmtFps(a.fps))} fps</dd>
      <dt>视频编码</dt><dd>${esc(a.video?.codec || "—")}${a.video?.profile ? ` · ${esc(a.video.profile)}` : ""}${a.video?.pixFmt ? ` · ${esc(a.video.pixFmt)}` : ""}</dd>
      <dt>音频信息</dt><dd>${esc(audioText)}</dd>`
    : "";
  return `
    <div class="detail-head">
      <h3 title="${esc(a.filename)}">${esc(a.filename)}</h3>
      <span class="kind-tag ${isVideo ? "video" : "image"}">${liveVideo || liveImage ? "实况照片" : isVideo ? "视频" : "图片"} · ${esc(a.format?.container || a.ext.replace(".", "").toUpperCase())}</span>
    </div>
    <div class="preview-box">${previewMedia}</div>
    ${liveVideo ? `<p class="preview-note">实况照片：已自动关联同名动态视频 <strong>${esc(liveVideo.filename)}</strong>，此处按动态预览；加入分镜制作时也会按动态视频渲染。</p>` : ""}
    ${liveImage ? `<p class="preview-note">实况照片的动态部分：已与静态图 <strong>${esc(liveImage.filename)}</strong> 自动关联。</p>` : ""}
    ${a.preview || ["HEIF", "HEIC"].includes(String(a.format?.container || "").toUpperCase()) ? `<p class="preview-note">HEIC 照片：浏览器不直接支持该格式，这里显示转换后的预览图（原始文件未改动）。</p>` : ""}
    <div class="detail-actions">
      <button type="button" class="btn btn-sm fav-toggle ${a.favorite ? "is-on" : ""}" data-detail-action="fav" data-asset-id="${esc(a.id)}">${a.favorite ? "♥ 已收藏" : "♡ 收藏"}</button>
      <button type="button" class="btn btn-sm ${a.status === "pending" ? "is-on amber" : ""}" data-detail-action="pending" data-asset-id="${esc(a.id)}">标记待选</button>
      <button type="button" class="btn btn-sm ${a.status === "excluded" ? "is-on danger" : ""}" data-detail-action="excluded" data-asset-id="${esc(a.id)}">排除</button>
      <button type="button" class="btn btn-sm" data-detail-action="normal" data-asset-id="${esc(a.id)}">清除标记</button>
    </div>
    <dl class="kv detail-kv">
      <dt>类型</dt><dd>${isVideo ? "视频" : "图片"} · ${esc(a.format?.container || "—")}${a.format?.longName ? `（${esc(a.format.longName)}）` : ""}</dd>
      <dt>文件大小</dt><dd>${esc(fmtBytes(a.size))}（${Number(a.size).toLocaleString("en-US")} 字节）</dd>
      <dt>分辨率</dt><dd>${a.width} × ${a.height}</dd>
      ${videoRows}
      <dt>标记</dt><dd>${a.favorite ? "已收藏" : "未收藏"} · ${ASSET_STATUS_LABEL[a.status] || "未标记"}</dd>
      <dt>导入时间</dt><dd>${esc(fmtTime(a.importedAt))}</dd>
      <dt>SHA-256</dt><dd class="mono" title="${esc(a.hash)}">${esc(a.hash.slice(0, 20))}…</dd>
      <dt>项目内文件</dt><dd class="mono">${esc(a.source)}</dd>
      <dt>原始素材</dt><dd>只读保留，不移动、不覆盖</dd>
    </dl>
    <button type="button" class="btn btn-sm btn-danger-ghost" data-detail-action="remove" data-asset-id="${esc(a.id)}">移除引用（不删除文件）</button>`;
}

function importPanelInner() {
  const imp = materialsState.import;
  const pct = imp.total ? Math.round((imp.done / imp.total) * 100) : 0;
  const statusText = imp.running
    ? `导入中 · 正在处理 ${Math.min(imp.done + 1, imp.total)}/${imp.total}${imp.current ? `：${imp.current}` : ""}`
    : imp.total
      ? `空闲 · 已处理 ${imp.done}/${imp.total}（成功 ${imp.ok} · 重复 ${imp.dup} · 失败 ${imp.fail}）`
      : "就绪 · 等待导入素材";
  const logs = imp.logs.slice(-40);
  return `
    <div class="import-head">
      <div class="import-status">
        <span class="dot ${imp.running ? "dot-amber" : imp.total ? "dot-green" : "dot-idle"}"></span>
        <strong>导入进度</strong>
        <span class="import-status-text">${esc(statusText)}</span>
      </div>
      <span class="import-pct">${pct}%</span>
    </div>
    <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
    <div class="log-list" aria-label="处理日志">
      ${
        logs.length
          ? logs
              .map(
                (e) =>
                  `<div class="log-line ${esc(e.level)}"><span class="log-time">${esc(e.time)}</span><span class="log-text">${esc(e.text)}</span></div>`,
              )
              .join("")
          : `<div class="log-empty">暂无日志。导入进展与错误会实时显示在这里。</div>`
      }
    </div>`;
}

function renderImportPanel() {
  const panel = document.getElementById("importPanel");
  if (!panel) return;
  panel.innerHTML = importPanelInner();
  const ll = panel.querySelector(".log-list");
  if (ll) ll.scrollTop = ll.scrollHeight;
}

function renderGrid() {
  const p = state.project;
  if (!p) return;
  const grid = document.getElementById("assetGrid");
  if (!grid) return;
  grid.innerHTML = gridHtml(p);
  const gc = document.getElementById("gridCount");
  if (gc) gc.textContent = gridCountText(p);
}

function renderDetailPanel() {
  const p = state.project;
  if (!p) return;
  const detail = document.getElementById("assetDetail");
  if (!detail) return;
  const oldVideo = detail.querySelector("video");
  const prevTime = oldVideo ? oldVideo.currentTime : 0;
  const wasPlaying = oldVideo ? !oldVideo.paused : false;
  detail.innerHTML = detailHtml(p);
  const newVideo = detail.querySelector("video");
  if (newVideo && prevTime > 0) {
    newVideo.addEventListener(
      "loadedmetadata",
      () => {
        try {
          newVideo.currentTime = prevTime;
        } catch {}
        if (wasPlaying) newVideo.play().catch(() => {});
      },
      { once: true },
    );
  }
}

function refreshMaterialsViews() {
  const p = state.project;
  if (!p) return;
  const assets = p.assets || [];
  const visible = assets.filter(assetMatches);
  if (materialsState.selectedId && !visible.some((a) => a.id === materialsState.selectedId)) {
    materialsState.selectedId = visible.length ? visible[0].id : null;
  }
  if (!materialsState.selectedId && visible.length) materialsState.selectedId = visible[0].id;
  const fp = document.getElementById("filterPanel");
  if (fp) fp.innerHTML = filterPanelInner(p);
  const kt = document.getElementById("materialKindTabs");
  if (kt) kt.innerHTML = materialKindTabsInner(p);
  renderGrid();
  renderDetailPanel();
  renderImportPanel();
}

function materialKindTabsInner(p) {
  const c = computeAssetCounts(p);
  const tabs = [
    ["all", "全部", c.all],
    ["image", "图片", c.image],
    ["video", "视频", c.video],
  ];
  return tabs
    .map(
      ([val, label, count]) =>
        `<button type="button" class="seg ${materialsState.type === val ? "active" : ""}" data-material-kind="${val}">${label} <span class="seg-count">${count}</span></button>`,
    )
    .join("");
}

function materialsTemplate(p) {
  const ratio = p.settings?.aspectRatio || "9:16";
  const fps = p.settings?.fps || 30;
  return `
    <div class="card project-bar">
      <div class="pb-item pb-name">
        <span class="pb-label">项目名称</span>
        <input id="renameInput" type="text" maxlength="80" value="${esc(p.name)}" />
        <button type="button" id="renameBtn" class="btn btn-sm">保存名称</button>
      </div>
      <div class="pb-item">
        <span class="pb-label">画面比例</span>
        <div class="segmented" id="aspectGroup" role="radiogroup" aria-label="画面比例">
          <button type="button" class="seg ${ratio === "9:16" ? "active" : ""}" data-aspect="9:16">9:16 竖屏</button>
          <button type="button" class="seg ${ratio === "16:9" ? "active" : ""}" data-aspect="16:9">16:9 横屏</button>
          <button type="button" class="seg ${ratio === "1:1" ? "active" : ""}" data-aspect="1:1">1:1 方形</button>
        </div>
      </div>
      <div class="pb-item">
        <span class="pb-label">帧率</span>
        <select id="fpsSelect">
          ${[25, 30, 60].map((v) => `<option value="${v}" ${Number(fps) === v ? "selected" : ""}>${v} fps</option>`).join("")}
        </select>
      </div>
      <span class="pb-meta" title="项目目录：projects\\${esc(p.id)}">${esc(p.settings?.resolution || "")} · ${esc(p.id)}</span>
    </div>

    <input id="assetFileInput" class="hidden" type="file" multiple accept=".jpg,.jpeg,.png,.webp,.gif,.bmp,.tif,.tiff,.heic,.heif,.mp4,.mov,.m4v,.webm,.mkv,.avi,.mts,.m2ts,.flv,image/*,video/*" />

    <div class="upload-hero" id="assetDropzone" role="button" tabindex="0" aria-label="拖入照片或视频，或点击选择文件">
      <div class="upload-hero-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="26" height="26"><path d="M12 16V5m0 0L8 9m4-4 4 4M5 19h14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </div>
      <div class="upload-hero-text">
        <strong>把你的素材，变成精彩视频。</strong>
        <p>拖入照片或视频，或点击添加素材 · 支持 JPG / PNG / HEIC / MP4 / MOV · 原始素材只读，不会修改或覆盖</p>
      </div>
      <button type="button" id="pickFilesBtn" class="btn btn-accent">＋ 添加素材</button>
    </div>

    <div class="asset-manager">
      <aside class="card filter-panel" id="filterPanel" aria-label="素材筛选"></aside>
      <section class="asset-panel">
        <div class="asset-grid-head">
          <div class="segmented kind-tabs" id="materialKindTabs" role="tablist" aria-label="素材分类">${materialKindTabsInner(p)}</div>
          <span id="gridCount" class="grid-count"></span>
        </div>
        <div id="assetGrid" class="asset-grid"></div>
        <p class="mini-note asset-grid-note">缩略图按文件哈希缓存，重复文件自动跳过</p>
      </section>
      <aside class="card detail-panel" id="assetDetail" aria-label="素材详细信息"></aside>
    </div>

    <section class="card import-panel" id="importPanel" aria-live="polite"></section>`;
}

function pushImportLog(level, text) {
  const imp = materialsState.import;
  imp.logs.push({ time: new Date().toLocaleTimeString("zh-CN", { hour12: false }), level, text });
  if (imp.logs.length > 100) imp.logs.splice(0, imp.logs.length - 100);
  renderImportPanel();
}

function enqueueFiles(fileList) {
  const files = Array.from(fileList || []);
  const pid = state.project?.id;
  if (!pid || !files.length) return;
  const imp = materialsState.import;
  for (const file of files) pendingUploads.push({ file, projectId: pid });
  imp.total += files.length;
  renderImportPanel();
  if (!uploadRunning) runUploadLoop();
}

async function runUploadLoop() {
  uploadRunning = true;
  const imp = materialsState.import;
  imp.running = true;
  renderImportPanel();
  while (pendingUploads.length) {
    const item = pendingUploads.shift();
    imp.current = item.file.name;
    renderImportPanel();
    await uploadOneFile(item);
    imp.done += 1;
    renderImportPanel();
  }
  imp.running = false;
  imp.current = "";
  renderImportPanel();
  uploadRunning = false;
}

async function uploadOneFile({ file, projectId }) {
  const imp = materialsState.import;
  pushImportLog("info", `开始导入：${file.name}（${fmtBytes(file.size)}）`);
  try {
    const res = await fetch(
      `/api/projects/${encodeURIComponent(projectId)}/assets/import?filename=${encodeURIComponent(file.name)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/octet-stream" },
        body: file,
      },
    );
    let data = null;
    try {
      data = await res.json();
    } catch {}
    if (!res.ok) throw new Error(data?.error || `导入失败（HTTP ${res.status}）`);
    const { asset, duplicate } = data;
    if (state.project && state.project.id === projectId) {
      state.project.assets = state.project.assets || [];
      const idx = state.project.assets.findIndex((a) => a.id === asset.id);
      if (idx >= 0) state.project.assets[idx] = asset;
      else state.project.assets.push(asset);
    }
    if (duplicate) {
      imp.dup += 1;
      pushImportLog("warn", `重复文件已跳过：${file.name}（与已有素材 ${asset.id} 内容相同）`);
    } else {
      imp.ok += 1;
      const meta =
        asset.kind === "video"
          ? `${asset.width}×${asset.height} · ${fmtDurShort(asset.duration)} · ${fmtFps(asset.fps)}fps`
          : `${asset.width}×${asset.height}`;
      pushImportLog("ok", `已导入：${file.name}（${asset.kind === "video" ? "视频" : "图片"} · ${meta}）`);
    }
    if (state.project && state.project.id === projectId) {
      setSaveState(`已保存 ${new Date().toLocaleTimeString("zh-CN", { hour12: false })}`, "ok");
      refreshMaterialsViews();
      if (!materialsState.selectedId) {
        materialsState.selectedId = asset.id;
        renderDetailPanel();
      }
    }
  } catch (err) {
    imp.fail += 1;
    pushImportLog("error", `导入失败：${file.name} — ${err.message}`);
  }
}

function scoreText(value) {
  if (value === null || value === undefined) return "—";
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

function highlightsHtml(an, asset) {
  if (asset.kind !== "video") return `<p class="afield-muted">图片素材无时间段</p>`;
  const list = Array.isArray(an.highlights) ? an.highlights : [];
  if (!list.length) return `<p class="afield-muted">模型未标注精彩片段</p>`;
  return `<div class="hl-list">${list
    .map(
      (h) =>
        `<div class="hl-row"><span class="hl-time">${Number(h.start).toFixed(1)}s – ${Number(h.end).toFixed(1)}s</span><span class="hl-reason">${esc(h.reason || "")}</span></div>`,
    )
    .join("")}</div>`;
}

function analysisResultHtml(asset, an, isRunning) {
  if (isRunning) {
    const model = state.meta?.vision?.model || "视觉模型";
    return `<div class="analysis-pending"><span class="spinner"></span>正在调用 ${esc(model)} 分析${asset.kind === "video" ? "视频画面帧" : "图片"}…</div>`;
  }
  if (!an) {
    return `<div class="analysis-idle">尚未分析。点击「开始分析」，由视觉模型生成画面内容、拍摄场景、主体、画面质量、推荐使用场景、精彩片段时间和素材评分；模型未返回的字段会明确标注，不会补造。</div>`;
  }
  if (an.status === "error") {
    return `<div class="notice danger compact"><div><strong>分析失败：</strong>${esc(an.error || "未知错误")}${an.analyzedAt ? ` <span class="sb-muted">（${esc(fmtTime(an.analyzedAt))}）</span>` : ""}</div></div>`;
  }
  const subjects =
    Array.isArray(an.subjects) && an.subjects.length
      ? an.subjects.join(" / ")
      : "—（模型未返回主体列表）";
  const composition = an.composition
    ? an.composition
    : "—（模型未单独返回构图字段，详见画面质量）";
  return `
    <div class="analysis-cards">
      <div class="an-card"><span class="an-label">场景识别</span><p>${esc(an.scene || "—（模型未返回场景）")}</p></div>
      <div class="an-card"><span class="an-label">主体识别</span><p>${esc(subjects)}</p></div>
      <div class="an-card"><span class="an-label">构图分析</span><p>${esc(composition)}</p></div>
      <div class="an-card"><span class="an-label">画面质量</span><p>${an.qualityScore !== null && an.qualityScore !== undefined ? `<strong class="an-score-inline">${esc(scoreText(an.qualityScore))}/10</strong> · ` : ""}${esc(an.quality || "—（模型未返回画面质量）")}</p></div>
      <div class="an-card wide"><span class="an-label">推荐使用场景</span><p>${esc(an.recommendedUse || "—（模型未返回推荐用途）")}</p></div>
    </div>
    <details class="analysis-details">
      <summary>展开完整分析结果</summary>
      <div class="analysis-details-body">
        <div class="analysis-result">
          <div class="analysis-score" title="素材综合评分（来自模型返回；未返回时显示 —）">
            <span class="score-num">${esc(scoreText(an.score))}</span>
            <span class="score-label">素材评分 / 10</span>
          </div>
          <div class="analysis-fields">
            <div class="afield afield-wide"><span class="afield-label">画面内容</span><p>${esc(an.summary || "—")}${an.content && an.content !== an.summary ? `<br /><span class="afield-sub">${esc(an.content)}</span>` : ""}</p></div>
            <div class="afield"><span class="afield-label">拍摄场景</span><p>${esc(an.scene || "—")}</p></div>
            <div class="afield"><span class="afield-label">画面质量</span><p>${an.qualityScore !== null && an.qualityScore !== undefined ? `<strong>${esc(scoreText(an.qualityScore))}/10</strong> · ` : ""}${esc(an.quality || "—")}</p></div>
            <div class="afield"><span class="afield-label">推荐使用位置</span><p>${esc(an.recommendedUse || "—")}</p></div>
            <div class="afield afield-wide"><span class="afield-label">精彩片段时间</span>${highlightsHtml(an, asset)}</div>
          </div>
        </div>
        ${Array.isArray(an.tags) && an.tags.length ? `<div class="analysis-tags">${an.tags.map((t) => `<span class="chip">${esc(t)}</span>`).join("")}</div>` : `<div class="analysis-foot">— 模型未返回标签</div>`}
        <div class="analysis-foot">模型 ${esc(an.model || "—")} · 分析时间 ${esc(fmtTime(an.analyzedAt))}${asset.kind === "video" && an.videoFrames ? ` · 抽取 ${an.videoFrames} 帧画面分析` : ""}</div>
      </div>
    </details>`;
}

function analysisRowHtml(p, a) {
  const pid = p.id;
  const an = a.analysis;
  const status = an?.status;
  const isRunning = analysisState.running && analysisState.currentId === a.id;
  const selected = a.selected !== false;
  const excluded = a.status === "excluded";
  const statusBadge = isRunning
    ? `<span class="badge phase">分析中</span>`
    : status === "done"
      ? `<span class="badge ok">已完成</span>`
      : status === "error"
        ? `<span class="badge danger">分析失败</span>`
        : `<span class="badge">未分析</span>`;
  const scoreBadge =
    status === "done"
      ? `<span class="badge an-score-badge" title="模型给出的素材综合评分">评分 ${esc(scoreText(an?.score))}/10</span>`
      : "";
  return `
    <article class="analysis-row ${isRunning ? "is-running" : ""} ${selected && !excluded ? "" : "is-unselected"}" data-analysis-row="${esc(a.id)}">
      <div class="analysis-thumb">
        <img src="/api/projects/${pid}/assets/${esc(a.id)}/thumb" alt="" loading="lazy" />
        ${a.kind === "video" ? `<span class="dur-badge">▶ ${esc(fmtDurShort(a.duration))}</span>` : ""}
      </div>
      <div class="analysis-main">
        <div class="analysis-head">
          <div class="analysis-title">
            <strong title="${esc(a.filename)}">${esc(a.filename)}</strong>
            <span class="analysis-meta">${a.kind === "video" ? "视频" : "图片"} · ${a.width}×${a.height}${a.kind === "video" ? ` · ${esc(fmtDurLong(a.duration))} · ${esc(fmtFps(a.fps))}fps` : ""}${excluded ? ` · <span class="txt-danger">已排除（不参与分镜）</span>` : ""}</span>
          </div>
          <div class="analysis-head-right">
            ${statusBadge}
            ${scoreBadge}
            <label class="check-pill ${selected ? "checked" : ""}" title="是否用于 AI 分镜生成">
              <input type="checkbox" data-analysis-select="${esc(a.id)}" ${selected ? "checked" : ""} ${excluded ? "disabled" : ""} />
              <span>用于分镜</span>
            </label>
            <button type="button" class="btn btn-sm ${status === "done" ? "" : "btn-accent"}" data-analyze="${esc(a.id)}" ${analysisState.running ? "disabled" : ""}>${isRunning ? "分析中…" : status === "done" ? "重新分析" : status === "error" ? "重试分析" : "开始分析"}</button>
          </div>
        </div>
        ${an?.status === "done" && an.summary ? `<p class="analysis-summary-line">${esc(an.summary)}</p>` : ""}
        ${analysisResultHtml(a, an, isRunning)}
      </div>
    </article>`;
}

function analysisTemplate() {
  const p = state.project;
  const assets = p.assets || [];
  const vision = state.meta?.vision || {};
  const done = assets.filter((a) => a.analysis?.status === "done").length;
  const failed = assets.filter((a) => a.analysis?.status === "error").length;
  const candidates = assets.filter((a) => a.selected !== false && a.status !== "excluded").length;
  const pct = analysisState.total ? Math.round((analysisState.done / analysisState.total) * 100) : 0;
  const progressText = analysisState.running
    ? `正在分析 ${Math.min(analysisState.done + 1, analysisState.total)}/${analysisState.total}：${analysisState.currentName || ""}`
    : `共 ${assets.length} 个素材 · 已完成 ${done} · 失败 ${failed} · 用于分镜 ${candidates}`;
  return `
    <div class="card analysis-toolbar">
      <div class="analysis-toolbar-left">
        <div class="vision-line">
          <span class="badge ${vision.configured ? "ok" : "danger"}">${vision.configured ? "视觉模型已配置" : "视觉模型未配置"}</span>
          <span class="sb-muted">${esc(vision.provider || "")} · <strong>${esc(vision.model || "—")}</strong> · 密钥保存在 workbench\\.env</span>
        </div>
        <div class="analysis-progress-line" id="analysisProgressText">${esc(progressText)}</div>
        ${analysisState.running ? `<div class="progress-track analysis-track"><div class="progress-fill" style="width:${pct}%"></div></div>` : ""}
      </div>
      <div class="analysis-toolbar-actions">
        <button type="button" class="btn btn-sm" data-analysis-bulk="select-all" ${analysisState.running || !assets.length ? "disabled" : ""}>全选用于分镜</button>
        <button type="button" class="btn btn-sm" data-analysis-bulk="select-none" ${analysisState.running || !assets.length ? "disabled" : ""}>全部取消</button>
        <button type="button" class="btn btn-accent btn-sm" id="analyzeAllBtn" ${analysisState.running || !assets.length ? "disabled" : ""}>${analysisState.running ? "分析中…" : "分析全部未分析"}</button>
      </div>
    </div>
    ${
      assets.length
        ? `<div class="analysis-list">${assets.map((a) => analysisRowHtml(p, a)).join("")}</div>`
        : `<div class="placeholder"><strong>还没有可分析的素材</strong><p>请先到「素材导入」拖入照片或视频，再回来进行视觉分析。</p></div>`
    }`;
}

function shotEditorHtml(p, s, idx, assetMap) {
  const a = assetMap.get(s.assetId);
  const isVideo = a?.kind === "video";
  const maxDur = isVideo ? Number(a?.duration) || 0 : 60;
  return `
    <div class="card-head">
      <h3>镜头属性 · 镜头 ${idx + 1}</h3>
      <span class="badge ${storyboardState.applying ? "phase" : "ok"}">${storyboardState.applying ? "保存中…" : "修改后点击应用"}</span>
    </div>
    ${
      a
        ? `<div class="shot-editor-source"><img src="/api/projects/${p.id}/assets/${esc(a.id)}/thumb" alt="" /><div><strong>${esc(a.filename)}</strong><span>${isVideo ? `视频 · 时长 ${Number(a.duration).toFixed(2)}s · ${a.width}×${a.height}` : `图片 · ${a.width}×${a.height}`}</span></div></div>`
        : `<div class="notice danger compact"><div>素材已从项目中移除，请删除该镜头或重新生成分镜。</div></div>`
    }
    <div class="editor-grid">
      <label class="field">
        <span>${isVideo ? "入点（秒）" : "起始（固定 0）"}</span>
        <input id="shotStart" data-preview="start" type="number" step="0.1" min="0" value="${Number(s.start).toFixed(2)}" ${isVideo ? "" : "disabled"} />
      </label>
      <label class="field">
        <span>${isVideo ? `出点（秒，≤ ${maxDur.toFixed(2)}）` : "展示时长（秒，作为结束时间）"}</span>
        <input id="shotEnd" data-preview="end" type="number" step="0.1" min="0" value="${Number(s.end).toFixed(2)}" />
      </label>
    </div>
    <label class="field"><span>画面描述</span><textarea id="shotDesc" data-preview="desc" rows="2" maxlength="500">${esc(s.description || "")}</textarea></label>
    <label class="field"><span>动画设计</span><input id="shotAnim" data-preview="anim" type="text" maxlength="160" value="${esc(s.animation || "")}" /></label>
    <label class="field"><span>转场设计</span><input id="shotTrans" data-preview="trans" type="text" maxlength="160" value="${esc(s.transition || "")}" /></label>
    <label class="field"><span>字幕内容</span><input id="shotSubtitle" data-preview="subtitle" type="text" maxlength="200" value="${esc(s.subtitle || "")}" /></label>
    <p id="shotEditError" class="form-error hidden"></p>
    <p class="editor-tip">可以直接在下方时间线拖动镜头两端来裁剪；这里修改数字、字幕或动画后，点「应用并保存」写入项目。</p>
    <div id="shotReplaceList" class="shot-replace-list ${storyboardState.replaceOpen ? "" : "hidden"}">
      ${(p.assets || [])
        .filter((x) => x.selected !== false && x.status !== "excluded")
        .map(
          (x) =>
            `<button type="button" class="shot-replace-item ${x.id === s.assetId ? "active" : ""}" data-shot-replace="${esc(x.id)}"><img src="/api/projects/${p.id}/assets/${esc(x.id)}/thumb" alt="" loading="lazy" draggable="false" /><span>${esc(x.filename)}</span></button>`,
        )
        .join("")}
    </div>
    <div class="editor-actions">
      <button type="button" class="btn btn-accent btn-sm" id="applyShotBtn" data-shot-id="${esc(s.id)}">应用并保存</button>
      <button type="button" class="btn btn-sm" id="shotReplaceBtn">替换素材</button>
      <button type="button" class="btn btn-sm danger" id="shotDeleteBtn" data-shot-id="${esc(s.id)}">删除镜头</button>
    </div>`;
}

/* ---------------- 剪映式时间线 ---------------- */

const TL_MIN_PPS = 10;
const TL_MAX_PPS = 240;
const TL_MIN_DUR = 0.2;
const TL_ICON = {
  play: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>',
  pause: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>',
  prev: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M7 5v14M19 6l-9 6 9 6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  next: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M17 5v14M5 6l9 6-9 6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  sound: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>',
  mute: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM16 9.5l5 5M21 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>',
  undo: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M8 5L3 10l5 5M4 10h10a6 6 0 0 1 0 12h-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>',
  redo: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M16 5l5 5-5 5M20 10H10a6 6 0 0 0 0 12h3" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>',
  split: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M12 3v7M12 14v7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="7.5" cy="17.5" r="2.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="16.5" cy="17.5" r="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9.5 15.8L19 4M14.5 15.8L5 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  trash: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  snap: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M8 3v6a4 4 0 0 0 8 0V3M12 13v8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  minus: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M5 12h14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  plus: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  fit: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

function tlShots() {
  const st = state.project?.storyboard;
  return Array.isArray(st?.shots) ? st.shots : [];
}

function tlAsset(id) {
  return (state.project?.assets || []).find((a) => a.id === id) || null;
}

function tlShotDur(s) {
  return Math.max(0, Number(s.end) - Number(s.start));
}

function tlSeq(shots = tlShots()) {
  let t = 0;
  return shots.map((s, index) => {
    const dur = tlShotDur(s);
    const item = { shot: s, index, seqStart: t, dur, asset: tlAsset(s.assetId) };
    t += dur;
    return item;
  });
}

function tlTotal(seq = tlSeq()) {
  return seq.reduce((sum, it) => sum + it.dur, 0);
}

function tlAt(t, seq = tlSeq()) {
  return seq.find((it) => t < it.seqStart + it.dur) || seq[seq.length - 1] || null;
}

function tlFmt(t) {
  const v = Math.max(0, Number(t) || 0);
  const m = Math.floor(v / 60);
  return `${m}:${(v - m * 60).toFixed(1).padStart(4, "0")}`;
}

function tlShort(text, max = 46) {
  const t = String(text || "");
  return t.length > max ? `${t.slice(0, max)}…` : t;
}

function tlActive() {
  return state.view === "stage" && state.project?.stage === "storyboard";
}

function tlBase(p, id) {
  return `/api/projects/${encodeURIComponent(p.id)}/assets/${encodeURIComponent(id)}`;
}

function tlHeadHtml(it) {
  if (!it) {
    return `<div class="sb-preview-head"><div class="sb-preview-title"><h3>预览</h3></div></div>`;
  }
  const { shot: s, asset: a } = it;
  const isVideo = a?.kind === "video";
  const liveVideo = a && !isVideo && a.liveVideoId ? tlAsset(a.liveVideoId) : null;
  const kind = !a ? "素材已移除" : liveVideo ? "实况照片（动态）" : isVideo ? "视频原片" : "图片";
  const ratio = state.project?.settings?.aspectRatio || "9:16";
  return `<div class="sb-preview-head">
      <div class="sb-preview-title"><h3>镜头 ${it.index + 1}</h3><span class="sb-muted" id="shotPreviewFile">${esc(a ? a.filename : "素材已移除")} · ${kind}</span></div>
      <div class="sb-preview-badges">
        <span class="badge phase" id="shotPreviewRange">${Number(s.start).toFixed(2)}s → ${Number(s.end).toFixed(2)}s</span>
        <span class="badge" id="shotPreviewDur">${ratio} · ${it.dur.toFixed(2)}s</span>
      </div>
    </div>`;
}

function tlStageHtml(it) {
  const p = state.project;
  const ratio = (p?.settings?.aspectRatio || "9:16").replace(":", "-");
  const s = it?.shot;
  const a = it?.asset;
  let media = `<div class="shot-preview-empty">时间线上还没有镜头<br />把左侧素材拖到下方，或点「AI 生成分镜」</div>`;
  if (a && p) {
    const isVideo = a.kind === "video";
    const liveVideo = !isVideo && a.liveVideoId ? tlAsset(a.liveVideoId) : null;
    if (liveVideo) {
      media = `<video class="shot-preview-media shot-preview-video" src="${tlBase(p, liveVideo.id)}/file" poster="${tlBase(p, a.id)}/thumb" muted loop playsinline preload="auto"></video>`;
    } else if (isVideo) {
      media = `<video id="edVideo" class="shot-preview-media shot-preview-video" src="${tlBase(p, a.id)}/file" playsinline preload="auto"></video>`;
    } else {
      media = `<img class="shot-preview-media shot-preview-image" src="${tlBase(p, a.id)}/preview" alt="${esc(a.filename)}" />`;
    }
  }
  return `<div class="shot-preview-stage ratio-${ratio}" id="shotPreviewStage">
      <div class="ed-media" id="edStageMedia">${media}</div>
      <div class="shot-preview-subtitle" id="shotPreviewSubtitle" ${s?.subtitle ? "" : "hidden"}>${esc(s?.subtitle || "")}</div>
      <div class="shot-preview-chip" id="shotPreviewAnim" ${s?.animation ? "" : "hidden"}>动画：${esc(s?.animation || "")}</div>
      <div class="shot-preview-chip right" id="shotPreviewTrans" ${s?.transition ? "" : "hidden"}>转场：${esc(s?.transition || "")}</div>
    </div>
    <div class="sb-preview-meta"><span class="mini-tag" id="shotPreviewDesc">画面：${esc(tlShort(s?.description || "（无画面描述）"))}</span></div>`;
}

function tlPlayerHtml(it) {
  storyboardState.mediaKey = it ? it.shot.id : "";
  return `${tlHeadHtml(it)}<div id="edStage">${tlStageHtml(it)}</div>
    <div class="ed-transport">
      <button type="button" class="ed-btn" id="edPrevBtn" title="上一个镜头">${TL_ICON.prev}</button>
      <button type="button" class="ed-btn primary" id="edPlayBtn" title="播放 / 暂停（空格）">${TL_ICON.play}</button>
      <button type="button" class="ed-btn" id="edNextBtn" title="下一个镜头">${TL_ICON.next}</button>
      <button type="button" class="ed-btn" id="edMuteBtn" title="静音 / 取消静音">${TL_ICON.sound}</button>
      <span class="ed-time"><b id="edCur">${tlFmt(storyboardState.playhead)}</b><span class="sb-muted">/</span><span id="edTotal">${tlFmt(tlTotal())}</span></span>
    </div>
    <p class="mini-note">空格 播放 · ← → 逐帧 · Delete 删除镜头 · Ctrl+Z 撤销。预览只在浏览器本地进行，不会改动原始素材。</p>`;
}

function tlBinHtml() {
  const p = state.project;
  const filter = storyboardState.binFilter;
  const candidates = (p.assets || []).filter((a) => a.selected !== false && a.status !== "excluded");
  const usage = new Map();
  tlShots().forEach((s) => usage.set(s.assetId, (usage.get(s.assetId) || 0) + 1));
  const list = candidates.filter((a) => filter === "all" || a.kind === filter);
  const chip = (id, label, count) =>
    `<button type="button" class="ed-chip ${filter === id ? "active" : ""}" data-bin-filter="${id}">${label} ${count}</button>`;
  return `<div class="card-head"><h3>素材库</h3><span class="badge phase">${candidates.length} 个可用</span></div>
    <div class="ed-filters">${chip("all", "全部", candidates.length)}${chip("video", "视频", candidates.filter((a) => a.kind === "video").length)}${chip("image", "图片", candidates.filter((a) => a.kind !== "video").length)}</div>
    <div class="ed-bin-list" id="edBinList">
      ${
        list.length
          ? list
              .map((a) => {
                const isVideo = a.kind === "video";
                const used = usage.get(a.id) || 0;
                return `<div class="ed-bin-item ${isVideo ? "" : "is-image"}" draggable="true" data-bin-id="${esc(a.id)}" title="拖到下方时间线，或点 ＋ 加到末尾">
                    <div class="ed-bin-thumb"><img src="${tlBase(p, a.id)}/thumb" alt="" loading="lazy" draggable="false" /><span>${isVideo ? "视频" : "图片"}</span>${used ? `<i>已用 ${used}</i>` : ""}</div>
                    <div class="ed-bin-name" title="${esc(a.filename)}">${esc(a.filename)}</div>
                    <div class="ed-bin-meta">${isVideo ? `${Number(a.duration).toFixed(1)} 秒` : `${a.width}×${a.height}`}</div>
                    <button type="button" class="ed-bin-add" data-bin-add="${esc(a.id)}" title="加到时间线末尾">＋</button>
                  </div>`;
              })
              .join("")
          : `<div class="ed-bin-empty">${candidates.length ? "没有这一类素材" : "没有可用素材，请先在「素材导入」添加，并在「AI 素材分析」勾选用于分镜"}</div>`
      }
    </div>`;
}

function tlRulerStep(pps) {
  for (const step of [0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120]) {
    if (step * pps >= 68) return step;
  }
  return 300;
}

function tlClipHtml(p, it, selected, pps) {
  const { shot: s, asset: a, dur } = it;
  const w = Math.max(10, dur * pps);
  const isVideo = a?.kind === "video";
  let frames = "";
  if (a) {
    if (isVideo) {
      const n = Math.max(1, Math.min(14, Math.ceil(w / 76)));
      const tiles = [];
      for (let k = 0; k < n; k++) {
        const t = (Number(s.start) + ((k + 0.5) / n) * dur).toFixed(2);
        tiles.push(`<div class="tl-frame" style="background-image:url('${tlBase(p, a.id)}/frame?t=${t}')"></div>`);
      }
      frames = tiles.join("");
    } else {
      frames = `<div class="tl-frame still" style="background-image:url('${tlBase(p, a.id)}/thumb')"></div>`;
    }
  } else {
    frames = `<div class="tl-frame missing">素材已移除</div>`;
  }
  return `<div class="tl-clip ${selected ? "selected" : ""} ${isVideo ? "" : "still"} ${a ? "" : "missing"}" data-clip-id="${esc(s.id)}" style="left:${(it.seqStart * pps).toFixed(2)}px;width:${w.toFixed(2)}px" title="镜头 ${it.index + 1}：${esc(a ? a.filename : "素材已移除")}（${dur.toFixed(2)} 秒）">
      <div class="tl-frames">${frames}</div>
      <div class="tl-clip-label"><b>${String(it.index + 1).padStart(2, "0")}</b><span>${esc(a ? a.filename : "素材已移除")}</span></div>
      <span class="tl-clip-dur">${dur.toFixed(1)}s</span>
      ${isVideo ? `<div class="tl-handle l" data-trim="l" title="拖动调整入点"></div>` : ""}
      <div class="tl-handle r" data-trim="r" title="拖动调整出点"></div>
    </div>`;
}

function tlInnerHtml() {
  const p = state.project;
  const seq = tlSeq();
  const total = tlTotal(seq);
  const pps = storyboardState.pps;
  const scroll = document.getElementById("tlScroll");
  const viewW = scroll ? scroll.clientWidth : 800;
  const width = Math.max(total * pps + 240, viewW);
  const selectedId = storyboardState.selectedShotId;
  const step = tlRulerStep(pps);
  let ticks = "";
  for (let k = 0; k * step <= total + 1e-6; k++) {
    const t = k * step;
    ticks += `<div class="tl-tick ${step >= 1 ? "major" : ""}" style="left:${(t * pps).toFixed(1)}px"><span>${tlFmt(t)}</span></div>`;
  }
  return {
    width,
    html: `<div class="tl-ruler" id="tlRuler">${ticks}</div>
      <div class="tl-track" id="tlTrack" style="width:${width.toFixed(0)}px">
        ${seq.map((it) => tlClipHtml(p, it, it.shot.id === selectedId, pps)).join("")}
        ${seq.length ? "" : `<div class="tl-empty">把素材拖到这里开始剪辑</div>`}
        <div class="tl-drop-line" id="tlDropLine" hidden></div>
      </div>
      <div class="tl-playhead" id="tlPlayhead" style="left:${(storyboardState.playhead * pps).toFixed(1)}px"><span></span></div>`,
  };
}

function tlToolbarHtml() {
  const btn = (id, icon, label, title, extra = "") =>
    `<button type="button" class="ed-btn ${extra}" id="${id}" title="${title}">${icon}<span>${label}</span></button>`;
  return `<div class="ed-tl-tools">
      ${btn("tlUndoBtn", TL_ICON.undo, "撤销", "撤销（Ctrl+Z）")}
      ${btn("tlRedoBtn", TL_ICON.redo, "重做", "重做（Ctrl+Shift+Z）")}
      <i class="ed-sep"></i>
      ${btn("tlSplitBtn", TL_ICON.split, "分割", "在播放头处分割选中的镜头（S）")}
      ${btn("tlDeleteBtn", TL_ICON.trash, "删除", "删除选中的镜头（Delete）")}
      <i class="ed-sep"></i>
      ${btn("tlSnapBtn", TL_ICON.snap, "吸附", "拖动时吸附到播放头和镜头边缘", storyboardState.snap ? "on" : "")}
      <span class="ed-tl-spacer"></span>
      ${btn("tlZoomOutBtn", TL_ICON.minus, "", "缩小")}
      ${btn("tlZoomInBtn", TL_ICON.plus, "", "放大")}
      ${btn("tlZoomFitBtn", TL_ICON.fit, "适应", "让整条时间线铺满窗口")}
    </div>`;
}

function storyboardTemplate() {
  const p = state.project;
  const assets = p.assets || [];
  const assetMap = new Map(assets.map((a) => [a.id, a]));
  const st = p.storyboard || { shots: [] };
  const shots = Array.isArray(st.shots) ? st.shots : [];
  const candidates = assets.filter((a) => a.selected !== false && a.status !== "excluded");
  const analyzedCount = candidates.filter((a) => a.analysis?.status === "done").length;
  const seq = tlSeq(shots);
  const totalDur = tlTotal(seq);
  let selectedShot = shots.find((s) => s.id === storyboardState.selectedShotId) || shots[0] || null;
  if (selectedShot) storyboardState.selectedShotId = selectedShot.id;
  else storyboardState.selectedShotId = null;
  storyboardState.playhead = Number.isFinite(storyboardState.playhead) ? Math.min(Math.max(0, storyboardState.playhead), totalDur) : 0;
  const genLabel = storyboardState.generating ? "生成中…" : shots.length ? "重新生成分镜" : "AI 生成分镜";
  const statusText = st.status === "generated" ? "AI 生成" : st.status === "edited" ? "已手动修改" : "草稿";
  const inner = tlInnerHtml();
  return `
    <div class="card sb-toolbar">
      <div class="sb-toolbar-info">
        <div class="sb-toolbar-line"><strong>可用素材 ${candidates.length} 个</strong><span class="sb-muted">（已分析 ${analyzedCount} 个）${
          shots.length ? ` · 时间线 ${shots.length} 个镜头 · 总时长 ${totalDur.toFixed(1)} 秒 · ${statusText}` : " · 时间线还是空的，把素材拖到下方开始"
        }</span></div>
      </div>
      <div class="sb-toolbar-actions">
        <button type="button" class="btn" id="generateStoryboardBtn" ${storyboardState.generating || !candidates.length ? "disabled" : ""}>${genLabel}</button>
      </div>
    </div>
    ${
      !candidates.length
        ? `<div class="notice warn"><div>没有可用于分镜的素材：请先到「素材导入」导入素材，或在「AI 素材分析」中勾选“用于分镜”（被排除的素材不会参与）。</div></div>`
        : ""
    }
    <div class="ed">
      <div class="ed-top">
        <aside class="card ed-bin" id="edBinCard" aria-label="素材库">${tlBinHtml()}</aside>
        <section class="card ed-player" id="edPlayer" aria-label="预览播放器">${tlPlayerHtml(tlAt(storyboardState.playhead, seq))}</section>
        <aside class="card ed-inspector" id="edInspector" aria-label="镜头属性">${
          selectedShot ? shotEditorHtml(p, selectedShot, shots.indexOf(selectedShot), assetMap) : `<div class="placeholder"><strong>还没有选中的镜头</strong><p>点击时间线上的镜头，在这里修改它的起止时间、字幕、动画和转场。</p></div>`
        }</aside>
      </div>
      <section class="card ed-timeline" id="edTimeline" aria-label="时间线">
        ${tlToolbarHtml()}
        <div class="tl-scroll" id="tlScroll" tabindex="0" aria-label="时间线，可用左右方向键逐帧移动播放头"><div class="tl-inner" id="tlInner" style="width:${inner.width.toFixed(0)}px">${inner.html}</div></div>
      </section>
    </div>`;
}

function tlRenderTimeline() {
  const el = document.getElementById("tlInner");
  if (!el) return;
  const inner = tlInnerHtml();
  el.style.width = `${inner.width.toFixed(0)}px`;
  el.innerHTML = inner.html;
}

function tlRenderPlayer(it) {
  const head = document.querySelector("#edPlayer .sb-preview-head");
  const stage = document.getElementById("edStage");
  if (head) head.outerHTML = tlHeadHtml(it);
  if (stage) stage.innerHTML = tlStageHtml(it);
  storyboardState.mediaKey = it ? it.shot.id : "";
  const video = document.getElementById("edVideo");
  if (video) {
    video.muted = storyboardState.muted;
    video.addEventListener("loadedmetadata", () => tlApplySeek(video));
    video.addEventListener("ended", () => {
      const it = tlAt(storyboardState.playhead);
      if (storyboardState.playing && it && it.shot.id === storyboardState.mediaKey) storyboardState.playhead = it.seqStart + it.dur;
    });
    if (video.readyState >= 1) tlApplySeek(video);
  }
}

function tlApplySeek(video) {
  const it = tlAt(storyboardState.playhead);
  if (!it || it.asset?.kind !== "video") return;
  const max = Math.max(0, Number(it.asset.duration) - 0.05);
  const t = Math.max(0, Math.min(Number(it.shot.start) + (storyboardState.playhead - it.seqStart), max));
  if (Math.abs(video.currentTime - t) > 0.04) video.currentTime = t;
}

function tlPaintPlayhead() {
  const ph = document.getElementById("tlPlayhead");
  if (ph) ph.style.left = `${(storyboardState.playhead * storyboardState.pps).toFixed(1)}px`;
  const cur = document.getElementById("edCur");
  if (cur) cur.textContent = tlFmt(storyboardState.playhead);
  const video = document.getElementById("edVideo");
  if (video && !storyboardState.playing) tlApplySeek(video);
}

function tlSeek(t) {
  if (!tlActive()) return;
  const total = tlTotal();
  storyboardState.playhead = Math.max(0, Math.min(Number(t) || 0, total));
  if (storyboardState.playhead >= total) tlStopPlayback();
  const it = tlAt(storyboardState.playhead);
  if (it && it.shot.id !== storyboardState.mediaKey) tlRenderPlayer(it);
  tlPaintPlayhead();
}

function tlPaintPlayButton() {
  const btn = document.getElementById("edPlayBtn");
  if (btn) btn.innerHTML = storyboardState.playing ? TL_ICON.pause : TL_ICON.play;
}

function tlPaintMute() {
  const btn = document.getElementById("edMuteBtn");
  if (btn) btn.innerHTML = storyboardState.muted ? TL_ICON.mute : TL_ICON.sound;
}

function tlPlayVideo(video) {
  if (!video) return;
  video.muted = storyboardState.muted;
  const started = video.play();
  if (started && started.catch) {
    started.catch(() => {
      video.muted = true;
      storyboardState.muted = true;
      tlPaintMute();
      video.play().catch(() => {});
    });
  }
}

function tlStopPlayback() {
  storyboardState.playing = false;
  const video = document.getElementById("edVideo");
  if (video) video.pause();
  tlPaintPlayButton();
}

function tlTogglePlay() {
  if (!tlActive()) return;
  if (storyboardState.playing) return tlStopPlayback();
  const total = tlTotal();
  if (!total) return toast("时间线上还没有镜头");
  if (storyboardState.playhead >= total - 0.01) storyboardState.playhead = 0;
  let it = tlAt(storyboardState.playhead);
  if (it && it.shot.id !== storyboardState.mediaKey) tlRenderPlayer(it);
  storyboardState.playing = true;
  tlPaintPlayButton();
  tlPlayVideo(document.getElementById("edVideo"));
  let last = performance.now();
  const step = (now) => {
    if (!storyboardState.playing) return;
    if (!tlActive()) return tlStopPlayback();
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    it = tlAt(storyboardState.playhead);
    const video = document.getElementById("edVideo");
    let t;
    if (it && video && it.asset?.kind === "video" && video.readyState >= 2 && !video.seeking) {
      t = it.seqStart + Math.max(0, video.currentTime - it.shot.start);
    } else {
      t = storyboardState.playhead + dt;
    }
    if (!it || t >= it.seqStart + it.dur) {
      const next = tlSeq()[it ? it.index + 1 : 0];
      if (!next) {
        storyboardState.playhead = tlTotal();
        return tlStopPlayback();
      }
      storyboardState.playhead = next.seqStart;
      tlRenderPlayer(next);
      tlPlayVideo(document.getElementById("edVideo"));
    } else {
      storyboardState.playhead = t;
    }
    tlPaintPlayhead();
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function tlJumpShot(dir) {
  const seq = tlSeq();
  if (!seq.length) return;
  const cur = tlAt(storyboardState.playhead, seq);
  if (!cur) return;
  const atStart = storyboardState.playhead <= cur.seqStart + 0.001;
  let next;
  if (dir > 0) next = atStart ? cur : seq[cur.index + 1] || null;
  else next = atStart ? seq[cur.index - 1] || null : cur;
  if (!next) return;
  tlStopPlayback();
  storyboardState.playhead = next.seqStart;
  tlSelect(next.shot.id, false);
}

function tlSelect(shotId, moveToStart = true) {
  const shots = tlShots();
  const shot = shots.find((s) => s.id === shotId);
  if (!shot) return;
  storyboardState.selectedShotId = shot.id;
  storyboardState.replaceOpen = false;
  document.querySelectorAll(".tl-clip").forEach((el) => el.classList.toggle("selected", el.dataset.clipId === shot.id));
  const idx = shots.indexOf(shot);
  const inspector = document.getElementById("edInspector");
  if (inspector) inspector.innerHTML = shotEditorHtml(state.project, shot, idx, new Map((state.project.assets || []).map((a) => [a.id, a])));
  if (moveToStart) {
    const it = tlSeq()[idx];
    tlSeek(it.seqStart);
  }
}

function tlNewShot(asset, shots) {
  const isVideo = asset.kind === "video";
  const dur = isVideo ? Math.min(3, Math.max(0.5, Number(asset.duration) || 3)) : 3;
  let id;
  do {
    id = `s_${Math.random().toString(36).slice(2, 8)}`;
  } while (shots.some((s) => s.id === id));
  return {
    id,
    assetId: asset.id,
    start: 0,
    end: Math.round(dur * 100) / 100,
    description: asset.analysis?.summary || asset.filename,
    animation: "",
    transition: "",
    subtitle: "",
  };
}

async function tlAddAsset(assetId, insertIndex = null) {
  const asset = tlAsset(assetId);
  if (!asset || storyboardState.applying) return;
  const shots = tlShots().map((s) => ({ ...s }));
  const at = insertIndex == null ? shots.length : Math.max(0, Math.min(insertIndex, shots.length));
  const shot = tlNewShot(asset, shots);
  shots.splice(at, 0, shot);
  storyboardState.playhead = shots.slice(0, at).reduce((sum, s) => sum + tlShotDur(s), 0);
  await saveStoryboardShots(shots, shot.id, `已添加镜头（${asset.filename}）`);
}

async function tlDeleteSelected() {
  const id = storyboardState.selectedShotId;
  const shots = tlShots().map((s) => ({ ...s }));
  const idx = shots.findIndex((s) => s.id === id);
  if (idx < 0 || storyboardState.applying) return;
  shots.splice(idx, 1);
  const keep = Math.min(idx, shots.length - 1);
  const prevSeq = tlSeq();
  storyboardState.playhead = keep >= 0 ? prevSeq.slice(0, keep).reduce((sum, it) => sum + it.dur, 0) : 0;
  await saveStoryboardShots(shots, keep >= 0 ? shots[keep].id : null, `已删除镜头 ${idx + 1}，可按 Ctrl+Z 撤销`);
}

async function tlSplit() {
  if (storyboardState.applying) return;
  const shots = tlShots().map((s) => ({ ...s }));
  const it = tlAt(storyboardState.playhead);
  if (!it) return;
  const local = storyboardState.playhead - it.seqStart;
  if (local < TL_MIN_DUR || it.dur - local < TL_MIN_DUR) return toast("播放头太靠近镜头边缘，无法分割");
  const left = shots[it.index];
  const right = { ...left };
  do {
    right.id = `s_${Math.random().toString(36).slice(2, 8)}`;
  } while (shots.some((s) => s.id === right.id));
  if (it.asset?.kind === "video") {
    right.start = Math.round((Number(left.start) + local) * 100) / 100;
    left.end = right.start;
  } else {
    left.end = Math.round(local * 100) / 100;
    right.end = Math.round((it.dur - local) * 100) / 100;
  }
  shots.splice(it.index + 1, 0, right);
  storyboardState.selectedShotId = right.id;
  await saveStoryboardShots(shots, right.id, `已在 ${local.toFixed(1)} 秒处分割镜头 ${it.index + 1}`);
}

async function tlReplaceAsset(shotId, assetId) {
  const asset = tlAsset(assetId);
  if (!asset || storyboardState.applying) return;
  const shots = tlShots().map((s) => ({ ...s }));
  const idx = shots.findIndex((s) => s.id === shotId);
  if (idx < 0) return;
  const fresh = tlNewShot(asset, shots);
  const shot = shots[idx];
  const keepDur = tlShotDur(shot);
  shots[idx] = {
    ...fresh,
    animation: shot.animation,
    transition: shot.transition,
    subtitle: shot.subtitle,
    end: asset.kind === "video" ? Math.max(TL_MIN_DUR, Math.min(keepDur || fresh.end, Number(asset.duration) || fresh.end)) : keepDur || fresh.end,
  };
  storyboardState.replaceOpen = false;
  await saveStoryboardShots(shots, shot.id, `镜头 ${idx + 1} 已换成 ${asset.filename}`);
}

async function tlUndo() {
  if (storyboardState.applying) return;
  const prev = storyboardState.history.pop();
  if (!prev) return toast("没有可以撤销的操作");
  storyboardState.future.push(JSON.stringify(tlShots()));
  const shots = JSON.parse(prev);
  const ids = new Set(shots.map((s) => s.id));
  if (!ids.has(storyboardState.selectedShotId)) storyboardState.selectedShotId = shots[0]?.id || null;
  await saveStoryboardShots(shots, storyboardState.selectedShotId, "已撤销", { record: false });
}

async function tlRedo() {
  if (storyboardState.applying) return;
  const next = storyboardState.future.pop();
  if (!next) return toast("没有可以重做的操作");
  storyboardState.history.push(JSON.stringify(tlShots()));
  const shots = JSON.parse(next);
  if (!shots.some((s) => s.id === storyboardState.selectedShotId)) storyboardState.selectedShotId = shots[0]?.id || null;
  await saveStoryboardShots(shots, storyboardState.selectedShotId, "已重做", { record: false });
}

function tlSetPps(pps) {
  const scroll = document.getElementById("tlScroll");
  if (!scroll) return;
  const viewW = scroll.clientWidth || 800;
  const centerT = (scroll.scrollLeft + viewW / 2) / storyboardState.pps;
  storyboardState.pps = Math.max(TL_MIN_PPS, Math.min(TL_MAX_PPS, pps));
  tlRenderTimeline();
  scroll.scrollLeft = Math.max(0, centerT * storyboardState.pps - viewW / 2);
}

function tlZoomFit() {
  const scroll = document.getElementById("tlScroll");
  const total = tlTotal();
  if (!scroll || !total) return;
  tlSetPps((scroll.clientWidth - 24) / total);
  scroll.scrollLeft = 0;
}

function tlPointerX(e) {
  const track = document.getElementById("tlTrack");
  return track ? e.clientX - track.getBoundingClientRect().left : 0;
}

function tlSnapTime(t, points) {
  if (!storyboardState.snap) return t;
  const tol = 8 / storyboardState.pps;
  for (const p of points) {
    if (Math.abs(t - p) < tol) return p;
  }
  return t;
}

function tlShiftAfter(index, dx) {
  document.querySelectorAll(".tl-clip").forEach((el, i) => {
    if (i > index) el.style.left = `${parseFloat(el.style.left) + dx}px`;
  });
}

function tlDropIndex(x) {
  const seq = tlSeq();
  const pps = storyboardState.pps;
  for (let i = 0; i < seq.length; i++) {
    if (x < (seq[i].seqStart + seq[i].dur / 2) * pps) return i;
  }
  return seq.length;
}

function tlShowDropLine(index, dragIndex = -1) {
  const line = document.getElementById("tlDropLine");
  if (!line) return null;
  const seq = tlSeq();
  const pps = storyboardState.pps;
  let target = index;
  if (dragIndex >= 0) {
    if (index === dragIndex || index === dragIndex + 1) {
      line.hidden = true;
      return null;
    }
    if (index > dragIndex) target = index - 1;
  }
  const x = target < seq.length ? seq[target].seqStart * pps : tlTotal(seq) * pps;
  line.hidden = false;
  line.style.left = `${x}px`;
  return target;
}

function tlStartDrag(drag) {
  storyboardState.drag = drag;
  window.addEventListener("pointermove", tlPointerMove);
  window.addEventListener("pointerup", tlPointerUp);
  window.addEventListener("pointercancel", tlPointerUp);
  document.body.classList.add("tl-dragging");
}

function tlPointerDown(e) {
  if (e.button !== 0 || !tlActive()) return;
  const clip = e.target.closest(".tl-clip");
  const handle = e.target.closest(".tl-handle");
  if (handle && clip) {
    e.preventDefault();
    const seq = tlSeq();
    const it = seq.find((x) => x.shot.id === clip.dataset.clipId);
    if (!it) return;
    tlStopPlayback();
    if (storyboardState.selectedShotId !== it.shot.id) tlSelect(it.shot.id, false);
    const side = handle.dataset.trim;
    tlStartDrag({ kind: `trim-${side}`, item: it, el: clip, x0: e.clientX, start: Number(it.shot.start), end: Number(it.shot.end), moved: false });
    return;
  }
  if (clip) {
    const seq = tlSeq();
    const it = seq.find((x) => x.shot.id === clip.dataset.clipId);
    if (!it) return;
    tlStopPlayback();
    if (storyboardState.selectedShotId !== it.shot.id) tlSelect(it.shot.id);
    tlStartDrag({ kind: "move", item: it, el: clip, x0: e.clientX, moved: false });
    return;
  }
  if (e.target.closest("#tlRuler, #tlPlayhead")) {
    e.preventDefault();
    tlStopPlayback();
    tlSeek(tlPointerX(e) / storyboardState.pps);
    tlStartDrag({ kind: "scrub", moved: true });
  }
}

function tlPointerMove(e) {
  const d = storyboardState.drag;
  if (!d) return;
  if (d.kind === "scrub") {
    tlSeek(tlPointerX(e) / storyboardState.pps);
    return;
  }
  const pps = storyboardState.pps;
  const dx = e.clientX - d.x0;
  if (!d.moved && Math.abs(dx) < 4) return;
  d.moved = true;
  d.el.classList.add("dragging");
  if (d.kind === "move") {
    d.lastX = e.clientX;
    tlShowDropLine(tlDropIndex(tlPointerX(e)), d.item.index);
    return;
  }
  const isVideo = d.item.asset?.kind === "video";
  const playheadSrc = Number(d.item.shot.start) + (storyboardState.playhead - d.item.seqStart);
  let delta = dx / pps;
  if (d.kind === "trim-r") {
    const max = isVideo ? Number(d.item.asset.duration) || 0 : 60;
    let end = tlSnapTime(d.end + delta, [d.start + TL_MIN_DUR, max, playheadSrc]);
    end = Math.max(d.start + TL_MIN_DUR, Math.min(max, end));
    end = Math.round(end * 20) / 20;
    const dur = end - d.start;
    d.value = { start: d.start, end };
    delta = (dur - d.item.dur) * pps;
    d.el.style.width = `${Math.max(10, dur * pps)}px`;
  } else {
    let start = tlSnapTime(d.start + delta, [0, playheadSrc]);
    start = Math.max(0, Math.min(d.end - TL_MIN_DUR, start));
    start = Math.round(start * 20) / 20;
    const dur = d.end - start;
    d.value = { start, end: d.end };
    delta = (dur - d.item.dur) * pps;
    d.el.style.left = `${(d.item.seqStart + start - d.start) * pps}px`;
    d.el.style.width = `${Math.max(10, dur * pps)}px`;
  }
  tlShiftAfter(d.item.index, delta);
  const label = d.el.querySelector(".tl-clip-dur");
  if (label) label.textContent = `${((d.value.end - d.value.start)).toFixed(1)}s`;
}

async function tlPointerUp() {
  const d = storyboardState.drag;
  storyboardState.drag = null;
  window.removeEventListener("pointermove", tlPointerMove);
  window.removeEventListener("pointerup", tlPointerUp);
  window.removeEventListener("pointercancel", tlPointerUp);
  document.body.classList.remove("tl-dragging");
  const line = document.getElementById("tlDropLine");
  if (line) line.hidden = true;
  if (!d || !d.moved) return;
  if (d.kind === "scrub") return;
  if (d.kind === "trim-r" || d.kind === "trim-l") {
    if (!d.value) return;
    const shots = tlShots().map((s) => ({ ...s }));
    const shot = shots.find((s) => s.id === d.item.shot.id);
    if (!shot) return;
    const before = tlShotDur(shot);
    shot.start = d.value.start;
    shot.end = d.value.end;
    const after = tlShotDur(shot);
    if (Math.abs(after - before) < 0.005) return;
    if (d.kind === "trim-l") storyboardState.playhead = Math.max(0, storyboardState.playhead - (after - before));
    await saveStoryboardShots(shots, shot.id, `镜头 ${d.item.index + 1} 已裁剪为 ${after.toFixed(1)} 秒`);
    return;
  }
  if (d.kind === "move") {
    const target = tlShowDropLine(tlDropIndex(tlPointerX({ clientX: d.lastX ?? d.x0 })), d.item.index);
    if (target == null) return;
    const shots = tlShots().map((s) => ({ ...s }));
    const from = shots.findIndex((s) => s.id === d.item.shot.id);
    const [moved] = shots.splice(from, 1);
    shots.splice(target, 0, moved);
    storyboardState.playhead = shots.slice(0, target).reduce((sum, s) => sum + tlShotDur(s), 0);
    await saveStoryboardShots(shots, moved.id, "镜头顺序已更新");
  }
}

function tlFitHeight() {
  const ed = document.querySelector(".ed");
  if (!ed) return;
  let top = 0;
  for (let node = ed; node; node = node.offsetParent) top += node.offsetTop;
  ed.style.height = `${Math.max(620, Math.floor(window.innerHeight - top - 18))}px`;
}

function tlSync() {
  if (!tlActive()) return;
  tlStopPlayback();
  tlFitHeight();
  const total = tlTotal();
  if (storyboardState.playhead > total) storyboardState.playhead = total;
  const video = document.getElementById("edVideo");
  if (video) {
    video.muted = storyboardState.muted;
    video.addEventListener("loadedmetadata", () => tlApplySeek(video));
    if (video.readyState >= 1) tlApplySeek(video);
  }
  tlPaintPlayhead();
  tlPaintMute();
  if (!tlShots().some((s) => s.id === storyboardState.selectedShotId)) storyboardState.selectedShotId = tlShots()[0]?.id || null;
}

async function runAnalysisQueue(ids, { force = false } = {}) {
  if (analysisState.running || !ids.length || !state.project) return;
  const pid = state.project.id;
  Object.assign(analysisState, { running: true, total: ids.length, done: 0, ok: 0, fail: 0, currentId: null, currentName: "" });
  renderStage();
  for (const id of ids) {
    const a = (state.project?.assets || []).find((x) => x.id === id);
    analysisState.currentId = id;
    analysisState.currentName = a?.filename || id;
    renderStage();
    try {
      const { project } = await api(`/api/projects/${pid}/assets/${id}/analyze`, { method: "POST", body: { force } });
      if (state.project?.id === pid) state.project = project;
      analysisState.ok += 1;
    } catch (err) {
      analysisState.fail += 1;
      toast(`「${analysisState.currentName}」分析失败：${err.message}`, true);
      try {
        const { project } = await api(`/api/projects/${pid}`);
        if (state.project?.id === pid) state.project = project;
      } catch {}
    }
    analysisState.done += 1;
    renderStage();
  }
  analysisState.running = false;
  analysisState.currentId = null;
  analysisState.currentName = "";
  setSaveState(`已保存 ${new Date().toLocaleTimeString("zh-CN", { hour12: false })}`, "ok");
  renderStage();
  if (analysisState.fail === 0) toast(`素材分析完成：成功 ${analysisState.ok} 个`);
  else toast(`素材分析结束：成功 ${analysisState.ok} 个，失败 ${analysisState.fail} 个`, true);
}

async function toggleAssetSelected(assetId, selected) {
  const pid = state.project?.id;
  if (!pid) return;
  try {
    const { project } = await api(`/api/projects/${pid}/assets/${assetId}`, { method: "PATCH", body: { selected } });
    if (state.project?.id === pid) {
      state.project = project;
      setSaveState(`已保存 ${new Date().toLocaleTimeString("zh-CN", { hour12: false })}`, "ok");
      renderStage();
    }
  } catch (err) {
    toast(`保存失败：${err.message}`, true);
    renderStage();
  }
}

async function setAllAssetsSelected(selected) {
  const pid = state.project?.id;
  if (!pid) return;
  const assets = state.project.assets || [];
  if (!assets.length) return;
  try {
    let project = state.project;
    for (const a of assets) {
      if (a.status === "excluded") continue;
      if ((a.selected !== false) === selected) continue;
      const res = await api(`/api/projects/${pid}/assets/${a.id}`, { method: "PATCH", body: { selected } });
      project = res.project;
    }
    if (state.project?.id === pid) {
      state.project = project;
      setSaveState(`已保存 ${new Date().toLocaleTimeString("zh-CN", { hour12: false })}`, "ok");
      renderStage();
    }
  } catch (err) {
    toast(`保存失败：${err.message}`, true);
    renderStage();
  }
}

async function generateStoryboard() {
  const p = state.project;
  if (!p || storyboardState.generating) return;
  if ((p.storyboard?.shots || []).length) {
    const ok = window.confirm("重新生成分镜会覆盖当前分镜（包括你手动调整的顺序和时间），是否继续？");
    if (!ok) return;
  }
  storyboardState.generating = true;
  renderStage();
  setSaveState("生成中…");
  try {
    const { project } = await api(`/api/projects/${encodeURIComponent(p.id)}/storyboard/generate`, { method: "POST", body: {} });
    if (state.project?.id === p.id) {
      state.project = project;
      storyboardState.generating = false;
      storyboardState.selectedShotId = project.storyboard?.shots?.[0]?.id || null;
      setSaveState(`已保存 ${new Date().toLocaleTimeString("zh-CN", { hour12: false })}`, "ok");
      renderStage();
      toast(`已生成 ${project.storyboard.shots.length} 个镜头`);
    }
  } catch (err) {
    storyboardState.generating = false;
    if (state.project?.id === p.id) renderStage();
    toast(`生成分镜失败：${err.message}`, true);
  }
}

async function saveStoryboardShots(shots, selectedId, okMsg, { record = true } = {}) {
  const p = state.project;
  if (!p || storyboardState.applying) return;
  const futureBefore = storyboardState.future;
  if (record) {
    storyboardState.history.push(JSON.stringify(p.storyboard?.shots || []));
    if (storyboardState.history.length > 60) storyboardState.history.shift();
    storyboardState.future = [];
  }
  storyboardState.applying = true;
  try {
    const { project } = await api(`/api/projects/${p.id}/storyboard`, { method: "PATCH", body: { shots } });
    if (state.project?.id === p.id) {
      state.project = project;
      if (selectedId !== undefined) storyboardState.selectedShotId = selectedId;
      setSaveState(`已保存 ${new Date().toLocaleTimeString("zh-CN", { hour12: false })}`, "ok");
      if (okMsg) toast(okMsg);
    }
  } catch (err) {
    if (record) {
      storyboardState.history.pop();
      storyboardState.future = futureBefore;
    }
    toast(`保存分镜失败：${err.message}`, true);
  } finally {
    storyboardState.applying = false;
    if (state.project?.id === p.id && state.project.stage === "storyboard" && state.view === "stage") renderStage();
  }
}

async function applyShotEdit(shotId) {
  const p = state.project;
  if (!p || storyboardState.applying) return;
  const shots = (p.storyboard?.shots || []).map((s) => ({ ...s }));
  const idx = shots.findIndex((s) => s.id === shotId);
  if (idx < 0) return;
  const showErr = (msg) => {
    const errEl = document.getElementById("shotEditError");
    if (errEl) {
      errEl.textContent = msg;
      errEl.classList.remove("hidden");
    }
    toast(msg, true);
  };
  const asset = (p.assets || []).find((a) => a.id === shots[idx].assetId);
  const isVideo = asset?.kind === "video";
  const end = Number(document.getElementById("shotEnd")?.value);
  const start = isVideo ? Number(document.getElementById("shotStart")?.value) : 0;
  if (!Number.isFinite(end) || end <= 0) return showErr("结束时间必须是大于 0 的数字");
  if (isVideo && !Number.isFinite(start)) return showErr("入点必须是数字");
  const s = shots[idx];
  s.start = isVideo ? start : 0;
  s.end = end;
  s.description = document.getElementById("shotDesc")?.value.trim() || "";
  s.animation = document.getElementById("shotAnim")?.value.trim() || "";
  s.transition = document.getElementById("shotTrans")?.value.trim() || "";
  s.subtitle = document.getElementById("shotSubtitle")?.value.trim() || "";
  await saveStoryboardShots(shots, shotId, `镜头 ${idx + 1} 已保存`);
}

function allMotionComps() {
  const cat = motionState.catalog;
  if (!cat) return [];
  return [...(cat.existing || []), ...(cat.generated || [])];
}

function selectedMotionComp() {
  return allMotionComps().find((c) => c.id === motionState.selectedId) || null;
}

function motionProjectBase() {
  const m = state.project?.motion;
  return m && typeof m === "object" && !Array.isArray(m) ? m : {};
}

function shouldRenderMotionCatalog() {
  return (
    state.view === "stage" &&
    state.project &&
    (state.project.stage === "motion" || state.project.stage === "production")
  );
}

async function ensureMotionCatalog(force = false) {
  if (motionState.loading) return;
  if (!force && (motionState.catalog || motionState.loadFailed)) return;
  motionState.loading = true;
  motionState.loadFailed = false;
  motionState.error = "";
  if (shouldRenderMotionCatalog()) renderStage();
  try {
    motionState.catalog = await api("/api/motion/compositions");
    const saved = state.project?.motion?.selectedId || null;
    if (motionState.selectedId && !allMotionComps().some((c) => c.id === motionState.selectedId)) {
      motionState.selectedId = saved && allMotionComps().some((c) => c.id === saved) ? saved : null;
    }
  } catch (err) {
    motionState.error = err.message;
    motionState.loadFailed = true;
  } finally {
    motionState.loading = false;
    if (shouldRenderMotionCatalog()) renderStage();
  }
}

async function selectMotionComposition(id) {
  if (!state.project) return;
  const comp = allMotionComps().find((c) => c.id === id);
  if (!comp) return;
  motionState.selectedId = id;
  const base = motionProjectBase();
  const ids = new Set(Array.isArray(base.generatedIds) ? base.generatedIds : []);
  if (comp.source === "generated") ids.add(id);
  const motion = { ...base, selectedId: id, generatedIds: Array.from(ids) };
  if (state.busy) {
    renderStage();
    return;
  }
  await patchProject({ motion });
}

async function generateMotionComponent() {
  if (motionState.generating || !state.project) return;
  const prompt = motionState.prompt.trim();
  if (!prompt) {
    motionState.genError = "请先填写想要的动画效果描述";
    renderStage();
    return;
  }
  const pid = state.project.id;
  const durationSeconds = Math.min(15, Math.max(1, Number(motionState.durationSeconds) || 4));
  motionState.durationSeconds = durationSeconds;
  motionState.generating = true;
  motionState.genError = "";
  renderStage();
  try {
    const data = await api("/api/motion/generate", {
      method: "POST",
      body: { prompt, durationSeconds, size: motionState.size },
    });
    motionState.generating = false;
    motionState.catalog = data.compositions;
    if (state.project?.id === pid) {
      motionState.selectedId = data.item.id;
      const base = motionProjectBase();
      const ids = new Set(Array.isArray(base.generatedIds) ? base.generatedIds : []);
      ids.add(data.item.id);
      await patchProject({ motion: { ...base, selectedId: data.item.id, generatedIds: Array.from(ids) } });
      toast(`AI 动画组件已生成并通过编译（第 ${data.attempts} 次尝试）`);
    } else {
      toast("AI 动画组件已生成，可在动画制作区查看");
    }
  } catch (err) {
    motionState.generating = false;
    motionState.genError = err.message;
    if (state.project?.id === pid && state.project?.stage === "motion") renderStage();
    toast(`生成失败：${err.message}`, true);
  }
}

function motionCompItemHtml(c, selected) {
  const dur = (Number(c.durationInFrames) / Number(c.fps || 30)).toFixed(1);
  return `
    <button type="button" class="motion-comp ${selected ? "selected" : ""}" data-motion-id="${esc(c.id)}" title="${esc(c.description || c.title)}">
      <div class="mc-top">
        <strong>${esc(c.title)}</strong>
        ${c.source === "generated" ? `<span class="mini-tag ai">AI</span>` : ""}
        ${c.transparent ? `<span class="mini-tag">透明</span>` : ""}
      </div>
      <div class="mc-sub">${esc(c.group)} · ${c.width}×${c.height} · ${dur}s</div>
      <div class="mc-sub2">${c.fps}fps · ${c.durationInFrames} 帧</div>
    </button>`;
}

function motionFmtTime(frame, fps) {
  const f = Math.max(0, Number(frame) || 0);
  const fpsv = Number(fps) || 30;
  const s = f / fpsv;
  const m = Math.floor(s / 60);
  const r = s - m * 60;
  return `${m}:${r.toFixed(1).padStart(4, "0")}`;
}

function motionMarkers() {
  const arr = motionProjectBase().markers;
  return Array.isArray(arr)
    ? arr
        .filter((m) => m && typeof m.id === "string" && Number.isFinite(Number(m.frame)))
        .map((m) => ({ ...m, frame: Math.max(0, Math.round(Number(m.frame))), note: String(m.note || "") }))
    : [];
}

function motionMarkersHtml(markers) {
  if (!markers.length) {
    return `<span class="mp-marker-empty">还没有帧标记：拖到关键画面 → 写一句批注 → 点「＋ 标记当前帧」</span>`;
  }
  return markers
    .map(
      (m) => `<span class="mp-marker-chip" role="button" tabindex="0" data-mp-marker="${esc(m.id)}" title="点击跳到第 ${m.frame + 1} 帧">
        <span class="mp-marker-frame">F${m.frame + 1}</span>
        <span class="mp-marker-note">${esc(m.note || "未命名标记")}</span>
        <button type="button" class="mp-marker-del" data-mp-marker-del="${esc(m.id)}" title="删除标记" aria-label="删除标记">×</button>
      </span>`,
    )
    .join("");
}

function motionPreviewHtml(sel) {
  if (!sel) {
    return `<div class="placeholder motion-placeholder"><strong>请选择左侧的动画组合</strong><p>选中后会在这里用 Remotion Player 实时渲染预览，支持播放、暂停、拖动进度。</p></div>`;
  }
  const total = Math.max(1, Number(sel.durationInFrames) || 1);
  const fps = Number(sel.fps) || 30;
  const frame = Math.min(Math.max(0, Math.round(motionState.frame || 0)), total - 1);
  const url = `/motion-preview/index.html?id=${encodeURIComponent(sel.id)}&bg=${encodeURIComponent(motionState.bg)}&speed=${motionState.speed}&autoplay=1&r=${motionState.reloadKey}`;
  const markers = motionMarkers();
  return `
    <div class="motion-preview-frame">
      <iframe id="motionPreviewFrame" class="motion-iframe" src="${url}" title="Remotion 实时预览：${esc(sel.title)}" allow="autoplay"></iframe>
    </div>
    <div class="mp-timeline" id="mpTimeline" aria-label="实时预览时间轴">
      <div class="mp-tl-row">
        <button type="button" class="mp-tl-btn" id="mpStepBackBtn" title="上一帧（←）">${MP_ICON.back}</button>
        <button type="button" class="mp-tl-btn primary" id="mpPlayBtn" title="播放 / 暂停">${motionState.playing ? MP_ICON.pause : MP_ICON.play}</button>
        <button type="button" class="mp-tl-btn" id="mpStepFwdBtn" title="下一帧（→）">${MP_ICON.fwd}</button>
        <input type="range" id="mpScrub" class="mp-scrub" min="0" max="${total - 1}" step="1" value="${frame}" aria-label="拖动时间轴逐帧查看" />
        <span class="mp-time" id="mpTime">${motionFmtTime(frame, fps)} / ${motionFmtTime(total - 1, fps)} · F ${frame + 1}/${total}</span>
        <div class="mp-speed" role="group" aria-label="预览速度">
          ${MP_SPEEDS.map((v) => `<button type="button" class="mp-chip ${motionState.speed === v ? "active" : ""}" data-mp-speed="${v}" title="以 ${v} 倍速预览">${v}×</button>`).join("")}
        </div>
      </div>
      <div class="mp-mark-row">
        <input type="text" id="mpMarkerNote" class="mp-mark-input" maxlength="60" placeholder="给这一帧写批注，例如：标题在这一帧完全入场 / 结尾淡出太早" value="${esc(motionState.markerNote || "")}" />
        <button type="button" class="btn btn-sm" id="mpAddMarkerBtn">＋ 标记当前帧</button>
      </div>
      <div class="mp-marker-list" id="mpMarkerList">${motionMarkersHtml(markers)}</div>
    </div>
    <div class="motion-preview-foot">
      <span class="mpf-note">由 @remotion/player 实时渲染 · 可拖时间轴逐帧看 / 切速度 / 换底色 / 给关键帧打标记（自动存进项目）</span>
      <span class="mpf-desc" title="${esc(sel.description || "")}">${esc(sel.description || "")}</span>
    </div>`;
}

function motionTemplate(p) {
  const remotion = state.meta?.remotion || {};
  const model = state.meta?.vision?.model || "视觉模型";
  const visionReady = Boolean(state.meta?.vision?.configured);
  const cat = motionState.catalog;
  const existingCount = cat?.existing?.length || 0;
  const genCount = cat?.generated?.length || 0;
  const comps = allMotionComps();
  const groups = [];
  (cat?.existing || []).forEach((c) => { if (!groups.includes(c.group)) groups.push(c.group); });
  if (genCount) groups.push("AI 生成");
  if (motionState.group !== "all" && !groups.includes(motionState.group)) motionState.group = "all";
  const visible = comps.filter((c) => motionState.group === "all" || c.group === motionState.group);
  if (!motionState.selectedId && comps.length) motionState.selectedId = comps[0].id;
  const sel = selectedMotionComp();
  if (sel && motionState.previewFor !== sel.id) {
    motionState.previewFor = sel.id;
    motionState.frame = 0;
    motionState.playing = false;
  }
  const gen = motionState.generating;
  const markerCount = motionMarkers().length;
  const durationValue = Math.min(15, Math.max(1, Number(motionState.durationSeconds) || 4));
  const sizeLabel = { "1080x1920": "1080×1920 竖屏", "1920x1080": "1920×1080 横屏", "1080x1080": "1080×1080 方形" };

  const libBody = !cat
    ? motionState.error
      ? `<div class="notice danger compact"><div>加载动画组合失败：${esc(motionState.error)}</div></div><button type="button" class="btn btn-sm" id="motionRetryCatalogBtn">重试加载</button>`
      : `<div class="motion-loading"><span class="spinner"></span> 正在加载动画组合…</div>`
    : visible.length
      ? visible.map((c) => motionCompItemHtml(c, sel && sel.id === c.id)).join("")
      : `<div class="motion-loading">该分组下暂无动画组合</div>`;

  const centerBody = !cat
    ? motionState.error
      ? `<div class="placeholder motion-placeholder"><strong>无法加载预览</strong><p>${esc(motionState.error)}</p></div>`
      : `<div class="placeholder motion-placeholder"><div class="motion-loading"><span class="spinner"></span> 正在加载预览组件…</div></div>`
    : motionPreviewHtml(sel);

  return `
    <div class="motion-layout">
      <aside class="card motion-lib" aria-label="动画组合库">
        <div class="card-head">
          <h3>动画组合库</h3>
          <span class="badge phase">现有 ${existingCount}${genCount ? ` · AI ${genCount}` : ""}</span>
        </div>
        <div class="motion-groups" role="tablist" aria-label="组合分组">
          <button type="button" class="motion-group-chip ${motionState.group === "all" ? "active" : ""}" data-motion-group="all">全部</button>
          ${groups.map((g) => `<button type="button" class="motion-group-chip ${motionState.group === g ? "active" : ""}" data-motion-group="${esc(g)}">${esc(g)}</button>`).join("")}
        </div>
        <div class="motion-comp-list" id="motionCompList">${libBody}</div>
      </aside>

      <section class="card motion-preview-card" aria-label="实时预览">
        <div class="card-head motion-preview-head">
          <div class="mph-left">
            <h3>${sel ? esc(sel.title) : "实时预览"}</h3>
            ${sel ? `<span class="mini-note">${esc(sel.group)} · ${sel.width}×${sel.height} · ${sel.fps}fps · ${(sel.durationInFrames / sel.fps).toFixed(1)}s · ${sel.durationInFrames} 帧 · ${sel.source === "generated" ? "AI 生成" : "现有组合"}</span>` : ""}
          </div>
          <div class="mph-right">
            <div class="segmented" role="radiogroup" aria-label="预览背景">
              <button type="button" class="seg ${motionState.bg === "checker" ? "active" : ""}" data-motion-bg="checker">棋盘格</button>
              <button type="button" class="seg ${motionState.bg === "black" ? "active" : ""}" data-motion-bg="black">黑底</button>
              <button type="button" class="seg ${motionState.bg === "light" ? "active" : ""}" data-motion-bg="light">浅底</button>
            </div>
            <button type="button" class="btn btn-sm" id="motionReloadBtn" title="重新载入当前预览">重新载入</button>
          </div>
        </div>
        ${centerBody}
      </section>

      <div class="motion-side-col">
        <div class="card">
          <div class="card-head">
            <h3>AI 生成动画组件</h3>
            <span class="badge ${visionReady ? "ok" : "danger"}">${visionReady ? esc(model) : "模型未配置"}</span>
          </div>
          <label class="field">
            <span>动画描述（透明底动效，最多 600 字）</span>
            <textarea id="motionPrompt" rows="4" maxlength="600" placeholder="描述你想要的画面、文字、配色与动效节奏，例如：透明底骑行数据卡片，速度、里程、时长依次弹出，青绿色霓虹描边，结尾淡出" ${gen ? "disabled" : ""}>${esc(motionState.prompt)}</textarea>
          </label>
          <div class="motion-presets">
            ${MOTION_PRESETS.map((pr) => `<button type="button" class="preset-chip" data-motion-preset="${esc(pr.text)}" ${gen ? "disabled" : ""}>${esc(pr.label)}</button>`).join("")}
          </div>
          <div class="mp-ae-head"><span>AE 感提示词</span><span class="mini-note">点一下追加到描述里</span></div>
          <div class="motion-presets">
            ${MOTION_AE_CHIPS.map((c) => `<button type="button" class="preset-chip ae" data-motion-ae="${esc(c.text)}" title="${esc(c.text)}" ${gen ? "disabled" : ""}>＋ ${esc(c.label)}</button>`).join("")}
          </div>
          <div class="editor-grid">
            <label class="field">
              <span>时长（秒，1–15）</span>
              <input id="motionDuration" type="number" min="1" max="15" step="1" value="${durationValue}" ${gen ? "disabled" : ""} />
            </label>
            <label class="field">
              <span>画面尺寸</span>
              <select id="motionSize" ${gen ? "disabled" : ""}>
                ${Object.entries(sizeLabel).map(([v, label]) => `<option value="${v}" ${motionState.size === v ? "selected" : ""}>${label}</option>`).join("")}
              </select>
            </label>
          </div>
          ${gen ? `<div class="notice compact"><div class="motion-gen-status"><span class="spinner"></span> 模型正在生成 TSX 组件并编译预览包（通常 20–90 秒），请稍候…</div></div>` : ""}
          ${motionState.genError ? `<div class="notice danger compact"><div>生成失败：${esc(motionState.genError)}</div></div>` : ""}
          <button type="button" class="btn btn-accent motion-generate-btn" id="motionGenerateBtn" ${gen || !visionReady ? "disabled" : ""}>${gen ? "生成中…" : "生成并加入动画库"}</button>
          <p class="mini-note" style="margin: 8px 0 0">生成的是真实 Remotion 组件（TSX），仅允许 <code>react</code> / <code>remotion</code>；自动校验、编译并打包进预览，成功后立即可以实时预览。</p>
        </div>

        <div class="card">
          <div class="card-head">
            <h3>当前所选动画</h3>
            <span class="badge ${sel ? "ok" : "phase"}">${sel ? (sel.source === "generated" ? "AI 生成" : "现有组合") : "未选择"}</span>
          </div>
          ${
            sel
              ? `<dl class="kv">
                  <dt>名称</dt><dd>${esc(sel.title)}</dd>
                  <dt>分组</dt><dd>${esc(sel.group)}</dd>
                  <dt>尺寸</dt><dd>${sel.width}×${sel.height} · ${sel.fps}fps</dd>
                  <dt>时长</dt><dd>${(sel.durationInFrames / sel.fps).toFixed(1)} 秒（${sel.durationInFrames} 帧）</dd>
                  <dt>背景</dt><dd>${sel.transparent ? "透明底（可叠加到素材上）" : "不透明画面"}</dd>
                  <dt>预览背景</dt><dd id="mpKvBg">${MP_BG_LABEL[motionState.bg] || "棋盘格"}</dd>
                  <dt>预览速度</dt><dd id="mpKvSpeed">${motionState.speed}×</dd>
                  <dt>帧标记</dt><dd id="mpKvMarkers">${markerCount} 个</dd>
                </dl>
                <p class="mini-note" style="margin: 8px 0 0">selectedId 与帧标记都保存在 project.json → motion，刷新或重新打开项目后自动恢复。</p>`
              : `<p class="card-sub" style="margin: 0">在左侧动画组合库中选择一个组合即可开始预览。</p>`
          }
        </div>

        <div class="card">
          <div class="card-head"><h3>Remotion 工程</h3><span class="badge ${remotion.present ? "ok" : "danger"}">${remotion.present ? "已就绪" : "未找到"}</span></div>
          <dl class="kv">
            <dt>工程目录</dt><dd>${esc(state.meta?.paths?.motion || "—")}</dd>
            <dt>Remotion 版本</dt><dd>${esc(remotion.version || "—")}</dd>
            <dt>组合数量</dt><dd>现有 ${existingCount} 个 · AI 生成 ${genCount} 个</dd>
            <dt>工程保护</dt><dd>未修改、未删除现有组合，不重新安装依赖</dd>
          </dl>
        </div>
      </div>
    </div>`;
}

function syncProductionOptions(p) {
  if (productionState.initFor === p.id) return;
  const saved = p.production?.options || {};
  productionState.initFor = p.id;
  productionState.burnSubtitles = typeof saved.burnSubtitles === "boolean" ? saved.burnSubtitles : true;
  productionState.overlayAnimation = Boolean(saved.overlayAnimation);
  productionState.animationOpacity = Number.isFinite(Number(saved.animationOpacity))
    ? Math.min(1, Math.max(0.05, Number(saved.animationOpacity)))
    : 1;
  productionState.previewKey = "final";
  productionState.startError = "";
  productionState.starting = false;
}

function productionStepText(status) {
  return { pending: "待执行", running: "进行中", done: "已完成", skipped: "已跳过", error: "失败" }[status] || status;
}

function productionBadge(status) {
  const map = { running: ["phase", "进行中"], done: ["ok", "已完成"], error: ["danger", "失败"] };
  return map[status] || ["phase", status || "未知"];
}

function productionJobsInner(production) {
  const pid = state.project ? encodeURIComponent(state.project.id) : "";
  const jobs = Array.isArray(production?.jobs) ? production.jobs : [];
  if (!jobs.length) {
    return `<p class="card-sub" style="margin:0">还没有制作任务。点击左侧「开始制作渲染」后，这里会显示每一步的真实执行状态与产出文件。</p>`;
  }
  const job = jobs[jobs.length - 1];
  const [badgeCls, badgeText] = productionBadge(job.status);
  const started = job.startedAt || job.createdAt;
  const elapsed = job.finishedAt
    ? `${Math.max(0, (new Date(job.finishedAt) - new Date(started)) / 1000).toFixed(1)} 秒`
    : "进行中";
  const older = [...jobs].reverse().slice(1, 8);
  return `
    <div class="job-head">
      <div class="job-head-line"><strong>任务 ${esc(job.id)}</strong><span class="badge ${badgeCls}">${badgeText}</span></div>
      <div class="mini-note">开始 ${esc(fmtTime(started))} · 耗时 ${esc(elapsed)}${job.target ? ` · 目标 ${job.target.width}×${job.target.height}@${job.target.fps}fps` : ""}</div>
    </div>
    <ol class="job-steps">
      ${(job.steps || [])
        .map(
          (st, i) => `
        <li class="job-step ${esc(st.status)}">
          <span class="job-step-icon">${st.status === "running" ? `<span class="spinner"></span>` : st.status === "done" ? "✓" : st.status === "error" ? "!" : st.status === "skipped" ? "–" : i + 1}</span>
          <div class="job-step-main"><strong>${esc(st.label)}</strong>${st.detail ? `<span>${esc(st.detail)}</span>` : ""}</div>
          <span class="job-step-state">${esc(productionStepText(st.status))}</span>
        </li>`,
        )
        .join("")}
    </ol>
    ${job.error ? `<div class="notice danger compact"><div>失败原因：${esc(job.error)}</div></div>` : ""}
    ${
      older.length
        ? `<details class="job-history"><summary>历史任务（${jobs.length}）</summary>${older
            .map((j) => {
              const [c, t] = productionBadge(j.status);
              return `<div class="job-history-row"><span>${esc(j.id)}</span><span class="badge ${c}">${t}</span><span class="mini-note">${esc(fmtTime(j.finishedAt || j.startedAt))}</span>${j.outputs?.archive ? `<a class="link" href="/api/projects/${pid}/production/file?file=${encodeURIComponent(j.outputs.archive)}" target="_blank" rel="noopener">成片</a>` : ""}</div>`;
            })
            .join("")}</details>`
        : ""
    }`;
}

function productionOutputPreviewHtml(p) {
  const latest = p.production?.latest;
  if (!latest) {
    return `<div class="placeholder"><strong>还没有成片</strong><p>完成一次制作渲染后，这里会显示成片预览和中间产物。</p></div>`;
  }
  const pid = encodeURIComponent(p.id);
  const opts = [
    ["final", "最终成片", latest.final],
    latest.animated ? ["animated", "动画合成（未混音）", latest.animated] : null,
    latest.subtitled ? ["subtitled", "字幕烧录（未叠加动画）", latest.subtitled] : null,
    ["base", "基础拼接", latest.base],
  ].filter(Boolean);
  let key = productionState.previewKey;
  if (!opts.some(([k]) => k === key)) key = "final";
  const cur = opts.find(([k]) => k === key) || opts[0];
  const v = encodeURIComponent(latest.updatedAt || latest.jobId || "");
  const videoUrl = `/api/projects/${pid}/production/file?file=${encodeURIComponent(cur[2])}&v=${v}`;
  return `
    <div class="prod-output-head">
      <div class="segmented" role="tablist" aria-label="预览产物">
        ${opts.map(([k, label]) => `<button type="button" class="seg ${k === key ? "active" : ""}" data-prod-preview="${k}">${esc(label)}</button>`).join("")}
      </div>
      <div class="mini-note">${latest.width}×${latest.height} · ${latest.fps}fps · ${Number(latest.durationSeconds).toFixed(2)}s · ${(latest.size / 1024 / 1024).toFixed(2)} MB · 任务 ${esc(latest.jobId)}</div>
    </div>
    <div class="prod-video-wrap"><video id="prodPreviewVideo" controls preload="metadata" src="${videoUrl}"></video></div>
    <div class="prod-artifacts">
      ${latest.archive ? `<a class="btn btn-sm" href="/api/projects/${pid}/production/file?file=${encodeURIComponent(latest.archive)}" download>下载成片（归档）</a>` : ""}
      ${latest.subtitleSrt ? `<a class="btn btn-sm" href="/api/projects/${pid}/production/file?file=${encodeURIComponent(latest.subtitleSrt)}" download>下载 SRT 字幕</a>` : ""}
      ${latest.subtitleAss ? `<a class="btn btn-sm" href="/api/projects/${pid}/production/file?file=${encodeURIComponent(latest.subtitleAss)}" download>下载 ASS 字幕</a>` : ""}
      ${latest.audioMix ? `<span class="mini-note">混音：${esc(latest.audioMix)} · 独立音轨：audio/stems/</span>` : ""}
    </div>
    <dl class="kv prod-output-kv">
      <dt>成片路径</dt><dd>projects\\${esc(p.id)}\\production\\work\\final.mp4</dd>
      <dt>历史归档</dt><dd>projects\\${esc(p.id)}\\${esc(latest.archive || "")}</dd>
      <dt>字幕</dt><dd>${latest.subtitleCount ? `${latest.subtitleCount} 条 · ${latest.subtitlesBurned ? "已烧录到画面" : "仅导出，未烧录"}` : "无字幕文本"}</dd>
      <dt>动画叠加</dt><dd>${latest.animation ? `${esc(latest.animation.title)} · ${latest.animation.frames} 帧 · 不透明度 ${Math.round((latest.animation.opacity || 1) * 100)}%` : "未叠加"}</dd>
      <dt>原始素材</dt><dd>只读使用，未被修改或覆盖</dd>
    </dl>`;
}

function productionTemplate(p) {
  syncProductionOptions(p);
  const prod = p.production || { jobs: [], outputs: [] };
  const shots = Array.isArray(p.storyboard?.shots) ? p.storyboard.shots : [];
  const assetMap = new Map((p.assets || []).map((a) => [a.id, a]));
  let totalDur = 0;
  let missing = 0;
  let subCount = 0;
  for (const s of shots) {
    totalDur += Math.max(0, Number(s.end) - Number(s.start));
    if (s.subtitle && String(s.subtitle).trim()) subCount += 1;
    if (!assetMap.has(s.assetId)) missing += 1;
  }
  const ratio = p.settings?.aspectRatio || "9:16";
  const fps = Number(p.settings?.fps) || 30;
  const resolution = p.settings?.resolution || (ratio === "16:9" ? "1920x1080" : ratio === "1:1" ? "1080x1080" : "1080x1920");
  const jobs = Array.isArray(prod.jobs) ? prod.jobs : [];
  const runningJob = jobs.find((j) => j.status === "running");
  const isRunning = Boolean(runningJob);
  const selectedId = p.motion?.selectedId || null;
  const comp = selectedId ? allMotionComps().find((c) => c.id === selectedId) : null;
  const animTitle = selectedId ? (comp ? comp.title : selectedId) : null;
  const animMeta = comp ? `${comp.width}×${comp.height} · ${(comp.durationInFrames / comp.fps).toFixed(1)}s（${comp.durationInFrames} 帧）` : "";
  const timelineError = !shots.length
    ? "还没有分镜镜头：请先到「分镜规划」生成或编辑分镜。"
    : missing
      ? `有 ${missing} 个镜头的素材已从项目中移除，请先在「分镜规划」修正。`
      : "";
  const longAnim = comp && comp.durationInFrames > 900;
  const pipeline = [
    ["准备时间线与素材", "校验分镜、素材与目标参数"],
    ["素材裁剪 / 拼接 / 比例与帧率统一", "逐镜头裁剪并统一到目标分辨率与帧率，不足部分加黑边适配"],
    ["字幕处理", "生成 SRT / ASS 字幕文件，可选烧录到画面"],
    ["动画合成", "Remotion 渲染透明 PNG 序列并叠加到画面"],
    ["音频混音与独立音轨导出", "按音频控制区设置混音，并保留每条启用音轨的独立 WAV"],
    ["合成最终视频", "视频流 + 混音音轨封装为 final.mp4 并归档"],
  ];
  return `
    <div class="card project-bar prod-settings-bar">
      <div class="pb-item">
        <span class="pb-label">画面比例</span>
        <div class="segmented" id="prodAspectGroup" role="radiogroup" aria-label="画面比例">
          <button type="button" class="seg ${ratio === "9:16" ? "active" : ""}" data-prod-aspect="9:16">9:16 竖屏</button>
          <button type="button" class="seg ${ratio === "16:9" ? "active" : ""}" data-prod-aspect="16:9">16:9 横屏</button>
          <button type="button" class="seg ${ratio === "1:1" ? "active" : ""}" data-prod-aspect="1:1">1:1 方形</button>
        </div>
      </div>
      <div class="pb-item">
        <span class="pb-label">帧率</span>
        <select id="prodFpsSelect">
          ${[25, 30, 60].map((v) => `<option value="${v}" ${fps === v ? "selected" : ""}>${v} fps</option>`).join("")}
        </select>
      </div>
      <span class="pb-meta">目标输出 ${esc(resolution)} · ${fps}fps</span>
    </div>

    <div class="prod-layout">
      <div class="prod-left">
        <div class="card">
          <div class="card-head"><h3>成片与中间产物</h3>${prod.latest ? `<span class="badge ok">最新完成</span>` : ""}</div>
          <div id="productionOutputsPanel">${productionOutputPreviewHtml(p)}</div>
        </div>

        <div class="card">
          <div class="card-head">
            <h3>制作设置</h3>
            <span class="badge ${timelineError ? "danger" : "ok"}">${timelineError ? "无法开始" : `${shots.length} 镜头 · ${totalDur.toFixed(1)}s`}</span>
          </div>
          ${timelineError ? `<div class="notice warn compact"><div>${esc(timelineError)}</div></div>` : ""}
          <div class="prod-option">
            <label class="prod-check"><input type="checkbox" id="prodBurnSubtitles" ${productionState.burnSubtitles ? "checked" : ""} ${isRunning ? "disabled" : ""} /><strong>字幕处理：烧录分镜字幕到画面</strong></label>
            <p class="mini-note">分镜中共 ${subCount} 条字幕文本。无论是否勾选，都会导出 SRT / ASS 字幕文件；勾选则用微软雅黑（黑描边白字）烧录到画面。</p>
          </div>
          <div class="prod-option">
            <label class="prod-check"><input type="checkbox" id="prodOverlayAnimation" ${productionState.overlayAnimation ? "checked" : ""} ${isRunning || !selectedId ? "disabled" : ""} /><strong>动画合成：叠加当前选中的 Remotion 动画</strong></label>
            <p class="mini-note">${selectedId ? `当前所选：${esc(animTitle || selectedId)}${animMeta ? `（${esc(animMeta)}）` : ""} · 可在「动画制作」更换` : "还没有选择动画组合：请先到「动画制作」选择一个动画。"}透明底动画从片头开始叠加（等比适配居中），超出片长自动截断。</p>
            ${
              selectedId
                ? `<label class="prod-opacity">不透明度 <input type="range" id="prodAnimOpacity" min="0.05" max="1" step="0.05" value="${productionState.animationOpacity}" ${isRunning || !productionState.overlayAnimation ? "disabled" : ""} /><span id="prodAnimOpacityVal">${Math.round(productionState.animationOpacity * 100)}%</span></label>`
                : ""
            }
            ${longAnim ? `<div class="notice warn compact" style="margin-top:8px"><div>所选动画约 ${(comp.durationInFrames / comp.fps).toFixed(0)} 秒，首次渲染 Remotion 帧序列可能需要数分钟（渲染后会缓存复用）。</div></div>` : ""}
          </div>
          <ol class="step-list prod-pipeline">
            ${pipeline
              .map(
                ([title, sub], i) => `
              <li class="step-row">
                <span class="step-idx">${i + 1}</span>
                <div class="step-main"><strong>${esc(title)}</strong><span>${esc(sub)}</span></div>
              </li>`,
              )
              .join("")}
          </ol>
          ${productionState.startError ? `<div class="notice danger compact"><div>无法开始：${esc(productionState.startError)}</div></div>` : ""}
          <button type="button" class="btn btn-accent prod-start-btn" id="prodStartBtn" ${isRunning || productionState.starting || timelineError ? "disabled" : ""}>${isRunning ? "制作中…" : productionState.starting ? "正在创建任务…" : "开始制作渲染"}</button>
          <p class="mini-note" style="margin:8px 0 0">渲染在后台真实执行，每一步状态写入 project.json；中间文件在 production/work/，每次完成的成片归档到 production/runs/&lt;任务ID&gt;/。原始素材只读，不会被修改或覆盖。</p>
        </div>
      </div>

      <div class="card prod-jobs-card">
        <div class="card-head"><h3>实时任务状态</h3><span class="badge phase">${isRunning ? "执行中" : jobs.length ? "空闲" : "未开始"}</span></div>
        <div id="productionJobsPanel">${productionJobsInner(prod)}</div>
      </div>
    </div>`;
}

async function ensureAudioData(force = false) {
  if (audioState.loading || !state.project) return;
  if (!force && (audioState.data || audioState.loadFailed)) return;
  audioState.loading = true;
  audioState.loadFailed = false;
  audioState.error = "";
  if (state.project.stage === "audio" && state.view === "stage") renderStage();
  const pid = state.project.id;
  try {
    const data = await api(`/api/projects/${encodeURIComponent(pid)}/audio`);
    if (state.project?.id === pid) audioState.data = data;
  } catch (err) {
    audioState.error = err.message;
    audioState.loadFailed = true;
  } finally {
    audioState.loading = false;
    if (state.project?.id === pid && state.project.stage === "audio" && state.view === "stage") renderStage();
  }
}

function audioTemplate(p) {
  const d = audioState.data;
  if (!d) {
    if (audioState.error) {
      return `<div class="notice danger"><div>加载音频设置失败：${esc(audioState.error)}</div></div><div><button type="button" class="btn btn-sm" id="audioRetryBtn">重试加载</button></div>`;
    }
    return `<div class="placeholder"><div class="motion-loading"><span class="spinner"></span> 正在加载音频设置…</div></div>`;
  }
  const pid = encodeURIComponent(p.id);
  const tl = d.timeline || { durationSeconds: 0, shotCount: 0, error: null };
  const sourceTracks = d.sourceTracks || [];
  const userTracks = d.userTracks || [];
  const mix = d.mix;
  const stems = d.stems || [];
  const busy = audioState.uploading || audioState.mixing;
  const enabledUser = userTracks.filter((t) => t.enabled).length;

  const srcHtml = sourceTracks.length
    ? sourceTracks
        .map(
          (t) => `
      <div class="audio-track ${t.enabled ? "" : "off"}">
        <div class="at-head">
          <label class="prod-check"><input type="checkbox" data-audio-source-toggle="${esc(t.shotId)}" ${t.enabled ? "checked" : ""} ${busy ? "disabled" : ""} /><strong>${esc(t.name)}</strong></label>
          <span class="mini-tag">原声</span>
        </div>
        <div class="at-meta mini-note">时间线 ${Number(t.timelineStart).toFixed(2)}s 开始 · 持续 ${Number(t.duration).toFixed(2)}s · ${esc(t.info?.codec || "音频")}${t.info?.sampleRate ? ` ${t.info.sampleRate}Hz` : ""}</div>
        <div class="at-controls">
          <label class="at-vol">音量 <input type="range" min="0" max="2" step="0.05" value="${t.volume}" data-audio-source-volume="${esc(t.shotId)}" ${busy ? "disabled" : ""} /><span data-audio-vol-label>${Math.round(t.volume * 100)}%</span></label>
          <label class="at-fade">淡入 <input type="number" min="0" max="10" step="0.1" value="${Number(t.fadeIn) || 0}" data-audio-source-fadein="${esc(t.shotId)}" ${busy ? "disabled" : ""} /> 秒</label>
          <label class="at-fade">淡出 <input type="number" min="0" max="10" step="0.1" value="${Number(t.fadeOut) || 0}" data-audio-source-fadeout="${esc(t.shotId)}" ${busy ? "disabled" : ""} /> 秒</label>
        </div>
      </div>`,
        )
        .join("")
    : `<p class="card-sub" style="margin:0">当前分镜里没有带原声音轨的视频镜头（图片与无声视频不会产生原声音轨）。</p>`;

  const userHtml = userTracks.length
    ? userTracks
        .map(
          (t) => `
      <div class="audio-track ${t.enabled ? "" : "off"}" data-track-id="${esc(t.id)}">
        <div class="at-head">
          <label class="prod-check"><input type="checkbox" data-audio-track-toggle="${esc(t.id)}" ${t.enabled ? "checked" : ""} ${busy ? "disabled" : ""} /><strong>${esc(t.name)}</strong></label>
          <span class="mini-tag ai">手动添加</span>
          <button type="button" class="icon-btn danger" data-audio-track-delete="${esc(t.id)}" title="移除音轨引用（保留项目内音频文件）" ${busy ? "disabled" : ""}>✕</button>
        </div>
        <div class="at-meta mini-note">时长 ${t.duration ? `${Number(t.duration).toFixed(2)}s` : "未知"} · ${esc(t.file)}</div>
        <div class="at-controls">
          <label class="at-vol">音量 <input type="range" min="0" max="2" step="0.05" value="${t.volume}" data-audio-track-volume="${esc(t.id)}" ${busy ? "disabled" : ""} /><span data-audio-vol-label>${Math.round(t.volume * 100)}%</span></label>
          <label class="at-offset">起始 <input type="number" min="0" max="600" step="0.5" value="${t.offset}" data-audio-track-offset="${esc(t.id)}" ${busy ? "disabled" : ""} /> 秒</label>
          <label class="at-fade">淡入 <input type="number" min="0" max="10" step="0.1" value="${Number(t.fadeIn) || 0}" data-audio-track-fadein="${esc(t.id)}" ${busy ? "disabled" : ""} /> 秒</label>
          <label class="at-fade">淡出 <input type="number" min="0" max="10" step="0.1" value="${Number(t.fadeOut) || 0}" data-audio-track-fadeout="${esc(t.id)}" ${busy ? "disabled" : ""} /> 秒</label>
          <label class="prod-check at-loop"><input type="checkbox" data-audio-track-loop="${esc(t.id)}" ${t.loop ? "checked" : ""} ${busy ? "disabled" : ""} />循环铺满时间线</label>
        </div>
      </div>`,
        )
        .join("")
    : `<p class="card-sub" style="margin:0">还没有手动添加的音轨。默认不自动添加背景音乐；点击上方「导入音频」手动添加背景音乐或配音，它会作为独立音轨保存在项目中。</p>`;

  return `
    <div class="card audio-toolbar">
      <div class="audio-toolbar-left">
        <div class="vision-line">
          <span class="badge ${d.bgmEnabled ? "phase" : "ok"}">${d.bgmEnabled ? `已手动启用 ${enabledUser} 条音轨` : "默认不自动添加背景音乐"}</span>
          <span class="sb-muted">时间线 ${tl.shotCount} 个镜头 · ${Number(tl.durationSeconds).toFixed(2)} 秒${tl.error ? ` · <span style="color:var(--danger)">${esc(tl.error)}</span>` : ""}</span>
        </div>
        <div class="sb-muted">最终音频由你自己选择和处理；每条启用音轨都会单独导出为与成片时间线对齐的 WAV，方便后续进入剪映作为独立音轨调整。</div>
      </div>
      <div class="audio-toolbar-actions">
        <input id="audioFileInput" class="file-hidden" type="file" accept=".wav,.mp3,.m4a,.aac,.ogg,.flac,audio/*" />
        <button type="button" class="btn btn-sm" id="audioImportBtn" ${busy ? "disabled" : ""}>${audioState.uploading ? "导入中…" : "导入音频"}</button>
        <button type="button" class="btn btn-accent btn-sm" id="audioMixBtn" ${busy || tl.error ? "disabled" : ""}>${audioState.mixing ? "混音中…" : "生成混音预览"}</button>
      </div>
    </div>
    ${audioState.uploadError ? `<div class="notice danger compact"><div>导入失败：${esc(audioState.uploadError)}</div></div>` : ""}
    ${audioState.mixError ? `<div class="notice danger compact"><div>混音失败：${esc(audioState.mixError)}</div></div>` : ""}
    <div class="audio-layout">
      <div class="audio-tracks-col">
        <div class="card">
          <div class="card-head"><h3>素材原声音轨（来自时间线视频）</h3><span class="badge phase">${sourceTracks.length} 条</span></div>
          <div class="audio-track-list">${srcHtml}</div>
        </div>
        <div class="card">
          <div class="card-head"><h3>手动添加的音轨（背景音乐 / 配音 / 音效）</h3><span class="badge ${userTracks.length ? "phase" : "ok"}">${userTracks.length ? `${userTracks.length} 条` : "未添加（默认无背景音乐）"}</span></div>
          <div class="audio-track-list">${userHtml}</div>
        </div>
      </div>
      <div class="audio-side-col">
        <div class="card">
          <div class="card-head"><h3>混音预览</h3>${mix ? `<span class="badge ok">已生成</span>` : `<span class="badge phase">未生成</span>`}</div>
          ${
            mix
              ? `<audio id="audioMixPlayer" controls preload="metadata" src="/api/projects/${pid}/production/file?file=${encodeURIComponent(mix.file)}&v=${encodeURIComponent(mix.createdAt || "")}"></audio>
                <dl class="kv" style="margin-top:10px">
                  <dt>混音文件</dt><dd>${esc(mix.file)}</dd>
                  <dt>时长</dt><dd>${Number(mix.durationSeconds).toFixed(2)} 秒</dd>
                  <dt>启用音轨</dt><dd>${mix.trackCount} 条${mix.activeTracks?.length ? `（${esc(mix.activeTracks.join("、"))}）` : ""}</dd>
                  <dt>生成时间</dt><dd>${esc(fmtTime(mix.createdAt))}</dd>
                </dl>`
              : `<p class="card-sub" style="margin:0">点击上方「生成混音预览」会按当前启用音轨与音量混音；制作渲染时也会自动重新生成，确保与成片一致。</p>`
          }
        </div>
        <div class="card">
          <div class="card-head"><h3>独立音轨（保留给剪映调整）</h3><span class="badge ${stems.length ? "ok" : "phase"}">${stems.length} 条 WAV</span></div>
          ${
            stems.length
              ? `<ul class="stem-list">${stems
                  .map(
                    (s) => `<li class="stem-row"><div class="stem-info"><strong>${esc(s.label)}</strong><span>${esc(s.file)}</span></div><a class="btn btn-sm" href="/api/projects/${pid}/production/file?file=${encodeURIComponent(s.file)}" download>下载</a></li>`,
                  )
                  .join("")}</ul>`
              : `<p class="card-sub" style="margin:0">生成混音或制作渲染后，每条启用音轨会单独导出为 48kHz 立体声 WAV（与成片时间线对齐；未启用音轨不导出）。</p>`
          }
          ${d.tracksManifest ? `<div style="margin-top:10px"><a class="btn btn-sm" href="/api/projects/${pid}/production/file?file=${encodeURIComponent(d.tracksManifest)}" download>下载音轨清单 tracks.json</a></div>` : ""}
          <p class="mini-note" style="margin:8px 0 0">独立音轨保存在项目目录 audio/stems/ 下，可分别导入剪映继续调整音量、淡入淡出和替换。</p>
        </div>
        <div class="card">
          <div class="card-head"><h3>音频策略</h3><span class="badge ok">默认不自动添加背景音乐</span></div>
          <dl class="kv">
            <dt>背景音乐</dt><dd>${d.bgmEnabled ? "已由你手动添加并启用" : "关闭 · 默认不自动添加"}</dd>
            <dt>原声处理</dt><dd>来自视频素材的原声，可单独开关与调节音量</dd>
            <dt>最终成片音频</dt><dd>仅使用本页启用的音轨混音；未启用任何音轨时输出静音轨</dd>
          </dl>
        </div>
      </div>
    </div>`;
}

function deliveryOutputSource(p) {
  const delivered = p.delivery?.finalVideo || null;
  const latest = p.production?.latest || null;
  if (delivered) {
    return {
      kind: "delivered",
      delivered,
      latest,
      outdated: Boolean(latest && (delivered.sourceJobId !== latest.jobId || delivered.sourceUpdatedAt !== (latest.updatedAt || null))),
      file: delivered.file,
      v: delivered.createdAt || "",
      meta: delivered,
      title: "已交付成片",
    };
  }
  if (latest) {
    return {
      kind: "latest",
      delivered: null,
      latest,
      outdated: false,
      file: latest.final || "production/work/final.mp4",
      v: latest.updatedAt || latest.jobId || "",
      meta: latest,
      title: "当前制作成片（尚未交付）",
    };
  }
  return null;
}

function deliveryFileListHtml(pid, files) {
  if (!files || !files.length) {
    return `<p class="card-sub" style="margin:0">deliver 文件夹为空：点击「交付当前成片」后会生成成片、字幕、混音、独立音轨和项目文件快照。</p>`;
  }
  return `<div class="deliver-file-list">${files
    .map(
      (f) => `
    <div class="deliver-file-row">
      <div class="df-info"><strong>${esc(f.name)}</strong><span>${esc(shortTime(f.mtime))} · ${esc(fmtBytes(f.size))}</span></div>
      <a class="btn btn-sm" href="/api/projects/${pid}/production/file?file=${encodeURIComponent(f.file)}" download>下载</a>
    </div>`,
    )
    .join("")}</div>`;
}

function deliveryProjectFilesHtml(p) {
  const info = deliveryState.info;
  if (!info) {
    if (deliveryState.error) return `<div class="notice danger compact"><div>加载交付信息失败：${esc(deliveryState.error)}</div></div>`;
    return `<div class="motion-loading"><span class="spinner"></span> 正在统计项目文件…</div>`;
  }
  const pf = info.projectFiles;
  return `
    <div class="pf-list">
      ${pf.items
        .map(
          (it) => `
        <div class="pf-row ${it.exists ? "" : "missing"}">
          <div class="pf-info"><strong>${esc(it.label)}</strong><span>${it.exists ? `${it.fileCount} 个文件` : "不存在"}</span></div>
          <span class="pf-size">${it.exists ? esc(fmtBytes(it.size)) : "—"}</span>
        </div>`,
        )
        .join("")}
    </div>
    <div class="pf-total">项目目录总大小 <strong>${esc(fmtBytes(pf.totalSize))}</strong> · 保留在 <code>projects\\${esc(p.id)}\\</code></div>
    <p class="mini-note" style="margin:8px 0 0">所有项目文件（原始素材副本、缩略图、分析抽帧、分镜、音频原文件、渲染中间产物、历史成片归档、交付文件）都会保留，不会被删除。</p>`;
}

function deliveryTemplate(p) {
  const prod = p.production || { jobs: [], outputs: [] };
  const jobs = Array.isArray(prod.jobs) ? prod.jobs : [];
  const isRunning = jobs.some((j) => j.status === "running");
  const src = deliveryOutputSource(p);
  const delivered = p.delivery?.finalVideo || null;
  const info = deliveryState.info;
  const deliverFiles = info?.deliverFiles || [];
  const busy = deliveryState.busyAction;
  const pid = encodeURIComponent(p.id);
  const history = Array.isArray(p.delivery?.history) ? p.delivery.history : [];
  const renders = Array.isArray(p.delivery?.renders) ? p.delivery.renders : [];

  const previewHtml = src
    ? `
    <div class="card-head" style="margin-bottom:10px">
      <div class="mph-left">
        <h3>${esc(src.title)}</h3>
        <span class="mini-note">${src.meta.width || "—"}×${src.meta.height || "—"} · ${src.meta.fps || "—"}fps · ${Number(src.meta.durationSeconds || 0).toFixed(2)}s · ${esc(fmtBytes(src.meta.size || 0))} · 来源任务 ${esc(src.meta.sourceJobId || src.meta.jobId || "—")}</span>
      </div>
      <span class="badge ${src.kind === "delivered" ? (src.outdated ? "phase" : "ok") : "phase"}">${src.kind === "delivered" ? (src.outdated ? "已交付 · 有更新版本" : "已交付 · 最新") : "尚未交付"}</span>
    </div>
    ${src.outdated ? `<div class="notice warn compact" style="margin-bottom:10px"><div>「视频合成」中已有更新的制作成片（任务 ${esc(src.latest.jobId)}），比已交付版本更新；点击「重新交付」可更新 deliver 文件夹。</div></div>` : ""}
    <div class="delivery-spec-grid">
      <div class="delivery-spec"><span>分辨率</span><strong>${src.meta.width || "—"}×${src.meta.height || "—"}</strong></div>
      <div class="delivery-spec"><span>时长</span><strong>${Number(src.meta.durationSeconds || 0).toFixed(2)} 秒</strong></div>
      <div class="delivery-spec"><span>帧率</span><strong>${src.meta.fps || "—"} fps</strong></div>
      <div class="delivery-spec"><span>文件大小</span><strong>${esc(fmtBytes(src.meta.size || 0))}</strong></div>
    </div>
    <div class="prod-video-wrap"><video id="deliveryPreviewVideo" controls preload="metadata" poster="${src.meta.poster ? `/api/projects/${pid}/production/file?file=${encodeURIComponent(src.meta.poster)}` : ""}" src="/api/projects/${pid}/production/file?file=${encodeURIComponent(src.file)}&v=${encodeURIComponent(src.v)}"></video></div>
    <div class="delivery-preview-meta">
      <dl class="kv">
        <dt>文件位置</dt><dd>projects\\${esc(p.id)}\\${esc(src.file)}</dd>
        <dt>字幕</dt><dd>${src.meta.subtitleCount ? `${src.meta.subtitleCount} 条 · ${src.meta.subtitlesBurned ? "已烧录到画面" : "仅导出未烧录"}` : "无字幕文本"}</dd>
        <dt>动画叠加</dt><dd>${src.meta.animation ? `${esc(src.meta.animation.title)} · ${src.meta.animation.frames} 帧 · 不透明度 ${Math.round((src.meta.animation.opacity || 1) * 100)}%` : "未叠加"}</dd>
        <dt>音频</dt><dd>${src.meta.audioMix ? `${esc(src.meta.audioMix)}${src.meta.stems?.length ? ` · 独立音轨 ${src.meta.stems.length} 条` : ""}` : "合成时按音频控制区混音"}</dd>
      </dl>
      <div class="prod-artifacts">
        <a class="btn btn-sm btn-accent" href="/api/projects/${pid}/production/file?file=${encodeURIComponent(src.file)}" download>下载成片</a>
        ${src.meta.manifest ? `<a class="btn btn-sm" href="/api/projects/${pid}/production/file?file=${encodeURIComponent(src.meta.manifest)}" download>下载交付清单</a>` : ""}
        ${src.meta.snapshot ? `<a class="btn btn-sm" href="/api/projects/${pid}/production/file?file=${encodeURIComponent(src.meta.snapshot)}" download>项目文件快照</a>` : ""}
      </div>
    </div>`
    : `<div class="placeholder">
        <strong>还没有成片</strong>
        <p>先在「视频制作」或「分镜规划」准备好时间线，然后点击右上角「重新渲染成片」；渲染完成后点击「交付当前成片」，成片与字幕、混音、独立音轨、项目文件快照会一起写入 deliver 文件夹。</p>
      </div>`;

  return `
    <div class="card delivery-toolbar">
      <div class="delivery-toolbar-left">
        <div class="vision-line">
          <span class="badge ${delivered ? "ok" : "phase"}">${delivered ? "已交付到 deliver 文件夹" : src ? "已有制作成片，尚未交付" : "尚未渲染"}</span>
          <span class="sb-muted">项目 ${esc(p.name)} · 输出文件夹 projects\\${esc(p.id)}\\deliver\\</span>
        </div>
        <div class="sb-muted">「重新渲染成片」会按当前分镜、画面比例/帧率、动画选择与音频设置重新跑完整制作管线（${esc((prod.options ? `${prod.options.burnSubtitles ? "烧录字幕" : "不烧录字幕"} · ${prod.options.overlayAnimation ? `叠加动画 ${prod.options.animationId}` : "不叠加动画"}` : "首次渲染默认烧录字幕、不叠加动画"))}）；每次渲染都会归档到 production/runs/。</div>
        ${deliveryState.actionError ? `<div class="notice danger compact"><div>${esc(deliveryState.actionError)}</div></div>` : ""}
        ${deliveryState.lastActionNote ? `<div class="notice compact"><div>${esc(deliveryState.lastActionNote)}</div></div>` : ""}
      </div>
      <div class="delivery-toolbar-actions">
        <button type="button" class="btn btn-sm" id="deliveryRerenderBtn" ${isRunning || busy ? "disabled" : ""}>${isRunning ? "重新渲染中…" : busy === "rerender" ? "正在启动…" : "重新渲染成片"}</button>
        <button type="button" class="btn btn-accent btn-sm" id="deliveryPublishBtn" ${!src || isRunning || busy ? "disabled" : ""}>${busy === "publish" ? "交付中…" : delivered ? "重新交付" : "交付当前成片"}</button>
        <button type="button" class="btn btn-sm" data-delivery-open="deliver" ${!delivered || busy ? "disabled" : ""} title="${delivered ? "在资源管理器中打开 deliver 文件夹" : "交付后可用"}">打开输出文件夹</button>
        <button type="button" class="btn btn-sm" data-delivery-open="project" ${busy ? "disabled" : ""}>打开项目文件夹</button>
      </div>
    </div>

    <div class="delivery-layout">
      <div class="delivery-left">
        <div class="card">${previewHtml}</div>
        <div class="card">
          <div class="card-head">
            <h3>输出文件夹 deliver</h3>
            <span class="badge ${deliverFiles.length ? "ok" : "phase"}">${deliverFiles.length ? `${deliverFiles.length} 个文件` : "空"}</span>
          </div>
          ${deliveryFileListHtml(pid, deliverFiles)}
          ${history.length > 1 ? `<p class="mini-note" style="margin:8px 0 0">累计交付 ${history.length} 次，最近交付 ${esc(fmtTime(history[history.length - 1].deliveredAt))}。</p>` : ""}
        </div>
      </div>
      <div class="delivery-side">
        <div class="card">
          <div class="card-head"><h3>实时任务状态</h3><span class="badge phase">${isRunning ? "执行中" : renders.length ? `交付页重新渲染 ${renders.length} 次` : jobs.length ? "空闲" : "未开始"}</span></div>
          <div id="productionJobsPanel">${productionJobsInner(prod)}</div>
        </div>
        <div class="card">
          <div class="card-head"><h3>保留完整项目文件</h3><span class="badge ok">只读原始素材</span></div>
          ${deliveryState.error ? `<div class="notice warn compact"><div>${esc(deliveryState.error)}</div></div>` : ""}
          <div id="deliveryProjectFiles">${deliveryProjectFilesHtml(p)}</div>
          ${deliveryState.error ? `<button type="button" class="btn btn-sm" id="deliveryRetryInfoBtn">重试统计</button>` : ""}
        </div>
      </div>
    </div>`;
}

async function refreshDeliveryInfo(force = false) {
  const p = state.project;
  if (!p || deliveryState.loading) return;
  const pid = p.id;
  const sig = p.updatedAt || "";
  if (!force && deliveryState.loadedPid === pid && deliveryState.loadedAt === sig) return;
  deliveryState.loading = true;
  try {
    const info = await api(`/api/projects/${encodeURIComponent(pid)}/delivery/info`);
    if (state.project?.id !== pid) return;
    deliveryState.info = info;
    deliveryState.loadedPid = pid;
    deliveryState.loadedAt = sig;
    deliveryState.error = "";
    deliveryState.loadFailed = false;
  } catch (err) {
    deliveryState.error = err.message;
    deliveryState.loadFailed = true;
    deliveryState.loadedPid = pid;
    deliveryState.loadedAt = sig;
  } finally {
    deliveryState.loading = false;
    if (state.project?.id === pid && state.project.stage === "delivery" && state.view === "stage") renderStage();
  }
}

async function publishDelivery() {
  if (!state.project || deliveryState.busyAction) return;
  const pid = state.project.id;
  deliveryState.busyAction = "publish";
  deliveryState.actionError = "";
  deliveryState.lastActionNote = "";
  renderStage();
  try {
    const data = await api(`/api/projects/${encodeURIComponent(pid)}/delivery/publish`, { method: "POST", body: {} });
    if (state.project?.id !== pid) return;
    state.project = data.project;
    deliveryState.info = null;
    deliveryState.loadedPid = null;
    deliveryState.lastActionNote = `成片已交付到 projects\\${pid}\\deliver\\（${data.manifest?.files?.length || 0} 个文件）`;
    toast("成片已交付到 deliver 文件夹");
  } catch (err) {
    deliveryState.actionError = err.message;
    toast(`交付失败：${err.message}`, true);
  }
  deliveryState.busyAction = "";
  if (state.project?.id === pid && state.project.stage === "delivery") renderStage();
}

async function rerenderDelivery() {
  if (!state.project || deliveryState.busyAction) return;
  const pid = state.project.id;
  if ((state.project.production?.jobs || []).some((j) => j.status === "running")) return;
  deliveryState.busyAction = "rerender";
  deliveryState.actionError = "";
  deliveryState.lastActionNote = "";
  renderStage();
  try {
    const data = await api(`/api/projects/${encodeURIComponent(pid)}/delivery/rerender`, { method: "POST", body: {} });
    if (state.project?.id === pid) state.project.production = data.production;
    toast("重新渲染任务已开始，正在后台执行");
  } catch (err) {
    deliveryState.actionError = err.message;
    toast(`无法重新渲染：${err.message}`, true);
  }
  deliveryState.busyAction = "";
  if (state.project?.id === pid && state.project.stage === "delivery" && state.view === "stage") renderStage();
  ensureProductionPolling();
}

async function openDeliveryFolder(target) {
  if (!state.project) return;
  const pid = state.project.id;
  deliveryState.actionError = "";
  try {
    const data = await api(`/api/projects/${encodeURIComponent(pid)}/delivery/open`, { method: "POST", body: { target } });
    deliveryState.lastActionNote = `已在资源管理器打开：${data.path}`;
    toast(`已打开文件夹：${data.path}`);
  } catch (err) {
    deliveryState.actionError = err.message;
    toast(`打开文件夹失败：${err.message}`, true);
  }
  if (state.project?.id === pid && state.project.stage === "delivery") renderStage();
}

function bindDeliveryEvents() {
  const body = $("#stageBody");
  if (body.dataset.deliveryBound === "1") return;
  body.dataset.deliveryBound = "1";
  body.addEventListener("click", async (e) => {
    if (!state.project) return;
    if (e.target.closest("#deliveryPublishBtn")) {
      await publishDelivery();
      return;
    }
    if (e.target.closest("#deliveryRerenderBtn")) {
      await rerenderDelivery();
      return;
    }
    const openBtn = e.target.closest("[data-delivery-open]");
    if (openBtn) {
      await openDeliveryFolder(openBtn.dataset.deliveryOpen);
      return;
    }
    if (e.target.closest("#deliveryRetryInfoBtn")) {
      await refreshDeliveryInfo(true);
    }
  });
}

/* ---------------- 第八阶段：宣传片工坊 ---------------- */

function isPromoActive() {
  return state.view === "stage" && state.project?.stage === "promo";
}

function stopPromoPolling() {
  if (promoState.pollTimer) {
    clearInterval(promoState.pollTimer);
    promoState.pollTimer = null;
  }
}

function stopPromoTimers() {
  stopPromoPolling();
  if (promoState.recTimer) {
    clearInterval(promoState.recTimer);
    promoState.recTimer = null;
  }
}

async function ensurePromoInfo(force = false) {
  const p = state.project;
  if (!p || promoState.loading) return;
  if (!force && promoState.loadedPid === p.id && promoState.data && Date.now() - promoState.loadedAt < 4000) return;
  const hadData = Boolean(promoState.data);
  promoState.loading = true;
  try {
    const data = await api(`/api/projects/${encodeURIComponent(p.id)}/promo/info`);
    if (state.project?.id !== p.id) return;
    promoState.data = data;
    promoState.loadedPid = p.id;
    promoState.loadedAt = Date.now();
    promoState.error = "";
    promoState.loadFailed = false;
    const lines = data.voiceLines || [];
    if (!promoState.voiceLineId || !lines.some((l) => l.id === promoState.voiceLineId)) {
      promoState.voiceLineId = lines[0]?.id || null;
    }
  } catch (err) {
    promoState.error = err.message;
    promoState.loadFailed = true;
    promoState.loadedPid = p.id;
    promoState.loadedAt = Date.now();
  } finally {
    promoState.loading = false;
    if (isPromoActive() && !hadData) renderStage();
    if (promoState.data?.running) ensurePromoPolling();
  }
}

function ensurePromoPolling() {
  const pid = state.project?.id;
  if (!pid || promoState.pollTimer) return;
  promoState.pollTimer = setInterval(async () => {
    const p = state.project;
    if (!p || p.id !== pid || !isPromoActive()) {
      stopPromoPolling();
      return;
    }
    try {
      const data = await api(`/api/projects/${encodeURIComponent(pid)}/promo/info`);
      if (state.project?.id !== pid) return;
      const wasRunning = Boolean(promoState.data?.running);
      promoState.data = data;
      if (wasRunning && !data.running) {
        stopPromoPolling();
        const last = data.jobs?.[data.jobs.length - 1];
        if (last?.status === "done") toast("宣传片任务完成，交付文件已更新");
        else if (last?.status === "error") toast(`宣传片任务失败：${last.error || "未知错误"}`, true);
        if (isPromoActive()) renderStage();
      } else {
        const logEl = document.getElementById("promoJobLog");
        if (logEl) logEl.textContent = data.latestLog || "任务运行中…";
        const statusEl = document.getElementById("promoJobStatus");
        if (statusEl) statusEl.textContent = data.running ? "渲染中…" : "空闲";
      }
    } catch {}
  }, 1800);
}

function promoShotsSafe(promo) {
  if (!promo) return [];
  if (Array.isArray(promo.shots)) return promo.shots;
  return [];
}

function promoInfoTemplate() {
  const info = promoState.data;
  const project = state.project;
  if (!info) {
    if (promoState.error) {
      return `<div class="notice danger"><div>加载宣传片信息失败：${esc(promoState.error)}</div></div><div><button type="button" class="btn btn-sm" id="promoRefreshBtn">重试加载</button></div>`;
    }
    return `<div class="placeholder"><div class="motion-loading"><span class="spinner"></span> 正在加载宣传片工坊…</div></div>`;
  }
  if (!info.promo) {
    return `<div class="card promo-empty-card">
      <div class="card-head"><h3>宣传片工坊尚未初始化</h3><span class="badge">${esc(project?.name || "")}</span></div>
      <p class="card-sub">这个项目还没有 promo/promo.json。请先准备宣传片脚本与交付物（promo/ 目录），或切换到已制作宣传片的项目（例如演示项目「雪后长治_冬日短片」）。</p>
      <div class="promo-empty-actions"><button type="button" class="btn btn-sm" id="promoRefreshBtn">重新读取</button></div>
    </div>`;
  }
  const promo = info.promo;
  const voiceLines = info.voiceLines || [];
  const selectedLine = voiceLines.find((l) => l.id === promoState.voiceLineId) || voiceLines[0] || null;
  if (selectedLine && promoState.voiceLineId !== selectedLine.id) promoState.voiceLineId = selectedLine.id;
  const cues = Array.isArray(promo.subtitleCues) ? promo.subtitleCues : [];
  const entry = promo.entry || { label: "工作台入口", note: "见置顶评论", url: "" };
  const copy = promo.copy || { title: "", description: "", tags: [], pinnedComment: "" };
  const shots = promoShotsSafe(promo);
  const deliverFiles = info.deliverFiles || [];
  const video = info.video;
  const cover = info.cover;
  const jobs = info.jobs || [];
  const running = Boolean(info.running);
  const lastJob = jobs[jobs.length - 1] || null;
  const overrides = voiceLines.filter((l) => l.override).length;
  const statusBadge = running
    ? `<span class="badge phase" id="promoJobStatus">渲染中…</span>`
    : lastJob?.status === "done"
      ? `<span class="badge ok">最近任务完成</span>`
      : lastJob?.status === "error"
        ? `<span class="badge danger">最近任务失败</span>`
        : video
          ? `<span class="badge ok">成片已就绪</span>`
          : `<span class="badge">尚未渲染</span>`;
  const formatSize = (n) => {
    const v = Number(n) || 0;
    if (v >= 1024 * 1024) return `${(v / 1024 / 1024).toFixed(2)} MB`;
    if (v >= 1024) return `${(v / 1024).toFixed(1)} KB`;
    return `${v} B`;
  };
  const recLineHtml = selectedLine
    ? `
      <div class="voice-rec-prompt">
        <div class="voice-rec-meta">
          <span>${esc(selectedLine.speaker || "旁白")} · ${Number(selectedLine.start).toFixed(2)}s – ${Number(selectedLine.end).toFixed(2)}s</span>
          <span id="voiceRecTimer" class="voice-rec-timer">${promoState.recording ? `${promoState.recElapsed.toFixed(1)}s` : ""}</span>
        </div>
        <p class="voice-rec-text">${esc(selectedLine.text)}</p>
      </div>
      ${
        promoState.recording
          ? `<div class="voice-rec-live"><span class="rec-dot"></span>正在录音… 请对着麦克风读出上面这句</div>`
          : ""
      }
      ${promoState.recError ? `<div class="notice danger compact"><div>${esc(promoState.recError)}</div></div>` : ""}
      <div class="voice-rec-actions">
        ${
          promoState.recording
            ? `<button type="button" id="voiceStopBtn" class="btn btn-accent">■ 停止并保存</button>`
            : `<button type="button" id="voiceRecBtn" class="btn btn-accent" ${promoState.savingVoice ? "disabled" : ""}>${promoState.savingVoice ? "保存中…" : selectedLine.override ? "重新录音" : "● 开始录音"}</button>`
        }
        ${selectedLine.override ? `<button type="button" id="voiceDeleteOverrideBtn" class="btn btn-sm btn-danger-ghost" ${promoState.recording || promoState.savingVoice ? "disabled" : ""}>删除真人录音</button>` : ""}
      </div>
      <div class="voice-audition">
        <span class="mini-note">试听当前句：</span>
        <button type="button" class="btn btn-sm" data-voice-play="${esc(selectedLine.originalUrl || "")}" ${selectedLine.originalUrl ? "" : "disabled"}>原 TTS</button>
        <button type="button" class="btn btn-sm" data-voice-play="${esc(selectedLine.overrideUrl || "")}" ${selectedLine.overrideUrl ? "" : "disabled"}>真人录音</button>
        <audio id="promoVoiceAudio" controls preload="none"></audio>
      </div>
      <details class="voice-text-edit">
        <summary>修改这句台词</summary>
        <textarea id="voiceLineText" rows="2" maxlength="300">${esc(selectedLine.text)}</textarea>
        <button type="button" id="saveVoiceTextBtn" class="btn btn-sm">保存台词</button>
      </details>
      <p class="mini-note">录音保存在 promo/assets/audio/voice_override/；保存后点击上方「按真人录音重生成」即可把成片旁白替换为你的录音。</p>`
    : `<p class="card-sub">promo.json 里没有口播稿数据。</p>`;

  return `
    <div class="card promo-toolbar">
      <div class="promo-toolbar-left">
        <div class="vision-line">
          <span class="badge phase">AI STUDIO 宣传片</span>
          <span class="badge ${video ? "ok" : "phase"}">${video ? "成片已生成" : "尚未生成成片"}</span>
          ${statusBadge}
          ${overrides ? `<span class="badge ok">真人录音 ${overrides} 句</span>` : `<span class="badge">使用 TTS 旁白</span>`}
        </div>
        <h3 class="promo-headline">${esc(promo.title || "AI 视频创作工作台 宣传片")}</h3>
        <p class="sb-muted">真实工作台录制 + Remotion 动效 + 本地合成配音/音效/BGM · 三栏编辑区：口播与真人录音 / 成片预览与交付 / 字幕与发布文案</p>
      </div>
      <div class="promo-toolbar-actions">
        <button type="button" class="btn btn-sm" id="promoRefreshBtn" ${running ? "disabled" : ""}>刷新信息</button>
        <button type="button" class="btn btn-sm" id="promoRenderPackageBtn" ${running || promoState.busy ? "disabled" : ""}>${promoState.busy === "package" ? "打包中…" : "重新打包"}</button>
        <button type="button" class="btn btn-sm" id="promoRenderAudioBtn" ${running || promoState.busy || !overrides ? "disabled" : ""} title="${overrides ? "用真人录音重新生成音频、封装并打包" : "先用下方真人录音小窗录制至少一句"}">按真人录音重生成</button>
        <button type="button" class="btn btn-accent btn-sm" id="promoRenderFullBtn" ${running || promoState.busy ? "disabled" : ""}>${running ? "渲染中…" : "重新渲染成片"}</button>
        <button type="button" class="btn btn-sm" id="promoOpenDeliverBtn" ${video ? "" : "disabled"}>打开交付文件夹</button>
      </div>
    </div>
    ${promoState.error ? `<div class="notice warn compact"><div>${esc(promoState.error)}</div></div>` : ""}
    ${
      running || lastJob?.status === "error"
        ? `<div class="card promo-job-card">
            <div class="card-head">
              <h3>${running ? "宣传片任务运行中" : "最近一次宣传片任务失败"}</h3>
              <span class="badge ${running ? "phase" : "danger"}">${running ? (lastJob?.mode === "full" ? "完整渲染" : lastJob?.mode === "audio" ? "重生成音频" : "重新打包") : esc(lastJob?.error || "失败")}</span>
            </div>
            <pre id="promoJobLog" class="promo-job-log">${esc(info.latestLog || (running ? "任务已启动，等待日志输出…" : "暂无日志"))}</pre>
          </div>`
        : ""
    }
    <div class="promo-layout">
      <section class="promo-col promo-voice-col">
        <div class="card">
          <div class="card-head"><h3>口播稿</h3><span class="badge phase">${voiceLines.length} 句</span></div>
          <div class="voice-line-list">
            ${voiceLines
              .map(
                (l) => `
              <button type="button" class="voice-line-item ${selectedLine?.id === l.id ? "active" : ""}" data-voice-line="${esc(l.id)}" ${promoState.recording ? "disabled" : ""}>
                <span class="vl-num">${esc(l.id.replace(/^[a-z]+/i, "").padStart(2, "0"))}</span>
                <span class="vl-main">
                  <span class="vl-text">${esc(l.text)}</span>
                  <span class="vl-meta">${esc(l.speaker || "旁白")} · ${Number(l.start).toFixed(1)}s – ${Number(l.end).toFixed(1)}s</span>
                </span>
                <span class="mini-tag ${l.override ? "sub" : "ai"}">${l.override ? "真人" : "TTS"}</span>
              </button>`,
              )
              .join("")}
          </div>
        </div>
        <div class="card voice-rec-card">
          <div class="card-head"><h3>真人录音小窗</h3><span class="badge ${selectedLine?.override ? "ok" : "phase"}">${selectedLine?.override ? "已保存真人录音" : "当前使用 TTS"}</span></div>
          ${recLineHtml}
        </div>
      </section>

      <section class="promo-col promo-preview-col">
        <div class="card promo-preview-card">
          <div class="card-head"><h3>成片预览</h3>${statusBadge}</div>
          ${
            video
              ? `<div class="promo-video-wrap"><video id="promoVideo" controls playsinline preload="metadata" ${cover ? `poster="${cover.url}"` : ""} src="${video.url}"></video></div>`
              : `<div class="placeholder"><strong>还没有成片文件</strong><p>点击右上角「重新渲染成片」后会生成 promo/deliver/final.mp4，并在这里预览。</p></div>`
          }
          <div class="promo-specs">
            <div class="promo-spec"><span>时长</span><strong>${Number(promo.duration || 64).toFixed(1)} 秒</strong></div>
            <div class="promo-spec"><span>规格</span><strong>${esc(`${promo.width || 1080}×${promo.height || 1920}`)}</strong></div>
            <div class="promo-spec"><span>帧率 / 编码</span><strong>${esc(String(promo.fps || 30))} fps · H.264</strong></div>
            <div class="promo-spec"><span>成片大小</span><strong>${video ? formatSize(video.size) : "—"}</strong></div>
          </div>
        </div>
        <div class="card">
          <div class="card-head"><h3>交付文件</h3><span class="badge ${deliverFiles.length ? "ok" : "phase"}">${deliverFiles.length} / 11 项</span></div>
          ${
            deliverFiles.length
              ? `<div class="promo-file-list">${deliverFiles
                  .map(
                    (f) => `
                  <div class="promo-file-row">
                    <div class="pf-info"><strong>${esc(f.name)}</strong><span>${formatSize(f.size)} · ${esc(fmtTime(f.mtime))}</span></div>
                    <a class="btn btn-sm" href="${f.url}" download>下载</a>
                  </div>`,
                  )
                  .join("")}</div>`
              : `<p class="card-sub" style="margin:0">deliver 目录还没有文件。重新渲染或重新打包后会生成 final.mp4、封面、字幕、音轨、脚本、分镜、工程快照、交付清单和发布文案。</p>`
          }
          <div class="promo-deliver-actions">
            <button type="button" class="btn btn-sm" id="promoOpenPromoBtn">打开 promo 目录</button>
            <button type="button" class="btn btn-sm" id="promoOpenDeliverBtn2" ${video ? "" : "disabled"}>打开 deliver 目录</button>
          </div>
        </div>
      </section>

      <section class="promo-col promo-edit-col">
        <div class="card">
          <div class="card-head"><h3>字幕与结尾配置</h3><button type="button" class="btn btn-accent btn-sm" id="promoSaveBtn">保存配置</button></div>
          <label class="field"><span>作品标题</span><input id="promoTitleInput" type="text" maxlength="120" value="${esc(promo.title || "")}" /></label>
          <div class="cue-edit-head"><span>字幕 / 大字文案（开始秒 · 结束秒 · 内容）</span></div>
          <div class="cue-edit-list">
            ${cues
              .map(
                (c, i) => `
              <div class="cue-edit-row" data-cue-index="${i}" data-cue-accent="${esc(c.accent || "")}">
                <input class="cue-start" type="number" step="0.05" min="0" max="70" value="${Number(c.start).toFixed(2)}" aria-label="字幕 ${i + 1} 开始时间" />
                <input class="cue-end" type="number" step="0.05" min="0" max="70" value="${Number(c.end).toFixed(2)}" aria-label="字幕 ${i + 1} 结束时间" />
                <input class="cue-text" type="text" maxlength="120" value="${esc(c.text)}" aria-label="字幕 ${i + 1} 文案" />
              </div>`,
              )
              .join("")}
          </div>
          <div class="editor-grid">
            <label class="field"><span>结尾入口主文案</span><input id="promoEntryLabel" type="text" maxlength="40" value="${esc(entry.label || "")}" /></label>
            <label class="field"><span>补充说明</span><input id="promoEntryNote" type="text" maxlength="60" value="${esc(entry.note || "")}" /></label>
          </div>
          <label class="field"><span>工作台公开网址（可选；留空时画面显示“工作台入口 · 见置顶评论”）</span><input id="promoEntryUrl" type="text" maxlength="300" placeholder="https://..." value="${esc(entry.url || "")}" /></label>
          <p class="mini-note">保存后需要重新渲染成片，字幕、结尾入口与发布文案才会写入交付文件。</p>
        </div>
        <div class="card">
          <div class="card-head"><h3>抖音发布文案</h3><span class="badge">随成片打包</span></div>
          <label class="field"><span>作品标题</span><input id="promoCopyTitle" type="text" maxlength="120" value="${esc(copy.title || "")}" /></label>
          <label class="field"><span>发布文案</span><textarea id="promoCopyDesc" rows="6">${esc(copy.description || "")}</textarea></label>
          <label class="field"><span>话题标签（空格分隔）</span><input id="promoCopyTags" type="text" value="${esc((copy.tags || []).join(" "))}" /></label>
          <label class="field"><span>置顶评论</span><textarea id="promoCopyPinned" rows="3">${esc(copy.pinnedComment || "")}</textarea></label>
        </div>
        <div class="card">
          <div class="card-head"><h3>宣传片分镜</h3><span class="badge">${shots.length} 段</span></div>
          <ol class="promo-shot-list">
            ${shots
              .map(
                (s) => `
              <li class="promo-shot-item">
                <div class="ps-head"><strong>${esc(s.id || "")} · ${esc(s.title || s.name || "")}</strong><span>${Number(s.start || 0).toFixed(0)}–${Number(s.end || 0).toFixed(0)}s</span></div>
                <p>${esc(s.visual || s.summary || "")}</p>
                ${s.subtitle ? `<span class="mini-tag sub">字：${esc(s.subtitle)}</span>` : ""}
              </li>`,
              )
              .join("")}
          </ol>
        </div>
      </section>
    </div>`;
}

function promoStageTemplate() {
  return promoInfoTemplate();
}

async function startPromoRender(mode) {
  if (!state.project || promoState.busy) return;
  if (promoState.data?.running) {
    toast("已有宣传片任务正在运行，请等待完成", true);
    return;
  }
  if (mode === "full" || mode === "audio") {
    const msg =
      mode === "full"
        ? "重新渲染会按当前配置完整执行：本地合成音频、Remotion 渲染、FFmpeg 封装和打包交付文件，可能需要几分钟。是否继续？"
        : "将用当前音轨设置与真人录音重新生成旁白/音效/BGM 混音，再封装成片并重新打包。是否继续？";
    if (!window.confirm(msg)) return;
  }
  const pid = state.project.id;
  promoState.busy = mode;
  renderStage();
  try {
    const data = await api(`/api/projects/${encodeURIComponent(pid)}/promo/render`, { method: "POST", body: { mode } });
    if (state.project?.id !== pid) return;
    if (data.info) promoState.data = data.info;
    toast("宣传片任务已开始，正在后台执行");
    ensurePromoPolling();
  } catch (err) {
    toast(`无法开始宣传片任务：${err.message}`, true);
  } finally {
    promoState.busy = "";
    if (state.project?.id === pid && isPromoActive()) renderStage();
  }
}

async function savePromoConfig() {
  const info = promoState.data;
  if (!state.project || !info?.promo) return;
  const pid = state.project.id;
  const cues = [];
  document.querySelectorAll(".cue-edit-row").forEach((row) => {
    cues.push({
      start: Number(row.querySelector(".cue-start")?.value),
      end: Number(row.querySelector(".cue-end")?.value),
      text: row.querySelector(".cue-text")?.value.trim() || "",
      accent: row.dataset.cueAccent || "",
    });
  });
  const payload = {
    title: document.getElementById("promoTitleInput")?.value.trim() || "",
    subtitleCues: cues,
    entry: {
      label: document.getElementById("promoEntryLabel")?.value.trim() || "",
      note: document.getElementById("promoEntryNote")?.value.trim() || "",
      url: document.getElementById("promoEntryUrl")?.value.trim() || "",
    },
    copy: {
      title: document.getElementById("promoCopyTitle")?.value.trim() || "",
      description: document.getElementById("promoCopyDesc")?.value || "",
      tags: (document.getElementById("promoCopyTags")?.value || "").split(/\s+/).map((s) => s.trim()).filter(Boolean),
      pinnedComment: document.getElementById("promoCopyPinned")?.value || "",
    },
  };
  promoState.busy = "save";
  try {
    const data = await api(`/api/projects/${encodeURIComponent(pid)}/promo/save`, { method: "POST", body: payload });
    if (state.project?.id !== pid) return;
    promoState.data = data.info;
    toast("宣传片配置已保存；重新渲染后写入交付文件");
    setSaveState(`已保存 ${new Date().toLocaleTimeString("zh-CN", { hour12: false })}`, "ok");
  } catch (err) {
    toast(`保存配置失败：${err.message}`, true);
  } finally {
    promoState.busy = "";
    if (state.project?.id === pid && isPromoActive()) renderStage();
  }
}

async function saveSelectedVoiceText() {
  const info = promoState.data;
  const pid = state.project?.id;
  if (!info?.promo || !pid) return;
  const lineId = promoState.voiceLineId;
  const text = document.getElementById("voiceLineText")?.value.trim() || "";
  if (!text) {
    toast("台词不能为空", true);
    return;
  }
  const voiceLines = (info.promo.voiceLines || []).map((l) => (l.id === lineId ? { ...l, text } : { ...l }));
  try {
    const data = await api(`/api/projects/${encodeURIComponent(pid)}/promo/save`, { method: "POST", body: { voiceLines } });
    if (state.project?.id !== pid) return;
    promoState.data = data.info;
    toast("台词已保存；重新生成音频后生效");
  } catch (err) {
    toast(`保存台词失败：${err.message}`, true);
  }
  if (isPromoActive()) renderStage();
}

async function startVoiceRecording() {
  if (!state.project || promoState.recording) return;
  promoState.recError = "";
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
    promoState.recError = "当前浏览器不支持麦克风录音（需要 HTTPS 或 localhost 环境与 MediaRecorder）";
    renderStage();
    return;
  }
  const lineId = promoState.voiceLineId;
  if (!lineId) return;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    const preferred = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
    const mimeType = preferred.find((m) => {
      try {
        return MediaRecorder.isTypeSupported(m);
      } catch {
        return false;
      }
    });
    const rec = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
    promoState.recChunks = [];
    rec.ondataavailable = (ev) => {
      if (ev.data && ev.data.size) promoState.recChunks.push(ev.data);
    };
    rec.onerror = (ev) => {
      promoState.recError = `录音出错：${ev.error?.message || "未知错误"}`;
    };
    rec.onstop = async () => {
      stream.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {}
      });
      clearInterval(promoState.recTimer);
      promoState.recTimer = null;
      const elapsed = promoState.recElapsed;
      promoState.recording = false;
      promoState.recorder = null;
      if (elapsed < 0.6) {
        promoState.recError = "录音太短（至少 1 秒），请重新录制";
        promoState.recChunks = [];
        if (isPromoActive()) renderStage();
        return;
      }
      const blob = new Blob(promoState.recChunks, { type: rec.mimeType || "audio/webm" });
      promoState.recChunks = [];
      await uploadVoiceRecording(blob, rec.mimeType || "audio/webm", lineId);
    };
    rec.start(250);
    promoState.recorder = rec;
    promoState.recording = true;
    promoState.recStartAt = performance.now();
    promoState.recElapsed = 0;
    promoState.recBlob = null;
    if (promoState.recTimer) clearInterval(promoState.recTimer);
    promoState.recTimer = setInterval(() => {
      promoState.recElapsed = (performance.now() - promoState.recStartAt) / 1000;
      if (promoState.recElapsed > 30) {
        try {
          rec.stop();
        } catch {}
        return;
      }
      const el = document.getElementById("voiceRecTimer");
      if (el) el.textContent = `${promoState.recElapsed.toFixed(1)}s`;
    }, 100);
    renderStage();
  } catch (err) {
    promoState.recError = `无法访问麦克风：${err.message || err}`;
    promoState.recording = false;
    renderStage();
  }
}

function stopVoiceRecording() {
  if (!promoState.recorder) return;
  try {
    promoState.recorder.stop();
  } catch {}
}

async function uploadVoiceRecording(blob, mime, lineId) {
  const pid = state.project?.id;
  if (!pid || !lineId) return;
  promoState.savingVoice = true;
  promoState.recError = "";
  renderStage();
  try {
    const res = await fetch(`/api/projects/${encodeURIComponent(pid)}/promo/voice?lineId=${encodeURIComponent(lineId)}`, {
      method: "POST",
      headers: { "Content-Type": (mime || "audio/webm").split(";")[0] },
      body: blob,
    });
    let data = null;
    try {
      data = await res.json();
    } catch {}
    if (!res.ok) throw new Error(data?.error || `录音保存失败（HTTP ${res.status}）`);
    if (state.project?.id === pid && data.info) promoState.data = data.info;
    toast("真人录音已保存；点击「按真人录音重生成」可替换成片旁白");
  } catch (err) {
    promoState.recError = err.message || "录音保存失败";
    toast(`录音保存失败：${promoState.recError}`, true);
  } finally {
    promoState.savingVoice = false;
    if (state.project?.id === pid && isPromoActive()) renderStage();
  }
}

async function deleteVoiceOverride() {
  const pid = state.project?.id;
  const lineId = promoState.voiceLineId;
  if (!pid || !lineId) return;
  if (!window.confirm("删除这句的真人录音，恢复使用 TTS 合成？")) return;
  try {
    const data = await api(`/api/projects/${encodeURIComponent(pid)}/promo/voice/${encodeURIComponent(lineId)}`, { method: "DELETE" });
    if (state.project?.id !== pid) return;
    promoState.data = data.info;
    toast("已删除真人录音，将恢复使用 TTS");
  } catch (err) {
    toast(`删除失败：${err.message}`, true);
  }
  if (isPromoActive()) renderStage();
}

function bindPromoEvents() {
  const body = $("#stageBody");
  if (body.dataset.promoBound === "1") return;
  body.dataset.promoBound = "1";

  body.addEventListener("click", async (e) => {
    if (!state.project) return;
    const t = e.target;
    if (t.closest("#promoRefreshBtn")) {
      await ensurePromoInfo(true);
      if (isPromoActive()) renderStage();
      return;
    }
    if (t.closest("#promoRenderFullBtn")) {
      await startPromoRender("full");
      return;
    }
    if (t.closest("#promoRenderAudioBtn")) {
      await startPromoRender("audio");
      return;
    }
    if (t.closest("#promoRenderPackageBtn")) {
      await startPromoRender("package");
      return;
    }
    if (t.closest("#promoSaveBtn")) {
      await savePromoConfig();
      return;
    }
    if (t.closest("#promoOpenDeliverBtn") || t.closest("#promoOpenDeliverBtn2")) {
      try {
        const data = await api(`/api/projects/${encodeURIComponent(state.project.id)}/promo/open`, { method: "POST", body: { target: "deliver" } });
        toast(`已打开交付文件夹：${data.path}`);
      } catch (err) {
        toast(`打开失败：${err.message}`, true);
      }
      return;
    }
    if (t.closest("#promoOpenPromoBtn")) {
      try {
        const data = await api(`/api/projects/${encodeURIComponent(state.project.id)}/promo/open`, { method: "POST", body: { target: "promo" } });
        toast(`已打开宣传片目录：${data.path}`);
      } catch (err) {
        toast(`打开失败：${err.message}`, true);
      }
      return;
    }
    const lineBtn = t.closest("[data-voice-line]");
    if (lineBtn) {
      if (promoState.recording) {
        toast("正在录音，请先停止并保存", true);
        return;
      }
      promoState.voiceLineId = lineBtn.dataset.voiceLine;
      promoState.recError = "";
      renderStage();
      return;
    }
    if (t.closest("#voiceRecBtn")) {
      await startVoiceRecording();
      return;
    }
    if (t.closest("#voiceStopBtn")) {
      stopVoiceRecording();
      return;
    }
    if (t.closest("#voiceDeleteOverrideBtn")) {
      await deleteVoiceOverride();
      return;
    }
    if (t.closest("#saveVoiceTextBtn")) {
      await saveSelectedVoiceText();
      return;
    }
    const playBtn = t.closest("[data-voice-play]");
    if (playBtn) {
      const src = playBtn.dataset.voicePlay;
      const audio = document.getElementById("promoVoiceAudio");
      if (audio && src) {
        audio.src = src;
        try {
          await audio.play();
        } catch {}
      }
      return;
    }
  });
}

function renderStage() {
  const p = state.project;
  if (!p) return;
  const s = stageDef(p.stage);
  const idx = STAGES.findIndex((x) => x.id === s.id) + 1;
  $("#stageEyebrow").textContent = `STAGE ${s.num} / ${String(STAGES.length).padStart(2, "0")}`;
  $("#stageTitle").textContent = s.title;
  $("#stageDesc").textContent = s.desc;
  const badge = $("#stageBadge");
  badge.textContent = s.phase;
  badge.className = String(s.phase).includes("已接入") ? "badge ok" : "badge phase";

  let html = "";
  switch (s.id) {
    case "materials":
      html = materialsTemplate(p);
      break;
    case "analysis":
      html = analysisTemplate();
      break;
    case "storyboard":
      html = storyboardTemplate();
      break;
    case "motion":
      html = motionTemplate();
      break;
    case "production":
      html = productionTemplate(p);
      break;
    case "audio":
      html = audioTemplate(p);
      break;
    case "delivery":
      html = deliveryTemplate(p);
      break;
    case "promo":
      html = promoStageTemplate();
      break;
    default:
      html = "";
  }
  const body = $("#stageBody");
  const prevVideo = s.id === "promo" ? body.querySelector("video#promoVideo") : null;
  const keep = prevVideo && prevVideo.readyState > 0
    ? { src: prevVideo.currentSrc, t: prevVideo.currentTime, playing: !prevVideo.paused, muted: prevVideo.muted, volume: prevVideo.volume }
    : null;
  body.innerHTML = html;
  bindStageEvents(s.id);
  if (s.id === "materials") refreshMaterialsViews();
  if (s.id === "storyboard") tlSync();
  if (keep) {
    const v = body.querySelector("video#promoVideo");
    if (!v || v.src !== keep.src) return;
    v.muted = keep.muted;
    v.volume = keep.volume;
    v.addEventListener(
      "loadedmetadata",
      () => {
        v.currentTime = keep.t;
        if (keep.playing) v.play().catch(() => {});
      },
      { once: true }
    );
  }
}

function fmtPct(v, digits = 2) {
  if (v === null || v === undefined || !Number.isFinite(Number(v))) return "—";
  return `${(Number(v) * 100).toFixed(digits)}%`;
}

function fmtInt(v) {
  if (v === null || v === undefined || !Number.isFinite(Number(v))) return "—";
  return Number(v).toLocaleString("zh-CN");
}

function fmtSeconds(v) {
  if (v === null || v === undefined || !Number.isFinite(Number(v))) return "—";
  return `${Number(v).toFixed(2)}s`;
}

function dyShortTitle(title, max = 26) {
  const t = String(title || "").replace(/\s+/g, " ").trim();
  if (!t) return "（无标题）";
  return t.length > max ? `${t.slice(0, max)}…` : t;
}

function dyDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function dyDuration(sec) {
  if (sec === null || sec === undefined || !Number.isFinite(Number(sec))) return "—";
  const s = Math.round(Number(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function dyJobTypeLabel(t) {
  return (
    {
      browser_sync_video_details: "作品详情同步",
      browser_sync_creator_data: "作品列表同步",
    }[t] || t || "同步任务"
  );
}

function dyJobStatusBadge(status) {
  const map = {
    completed: ["完成", "ok"],
    partial: ["部分完成", "phase"],
    failed: ["失败", "danger"],
    error: ["失败", "danger"],
    running: ["进行中", "phase"],
    queued: ["排队中", "phase"],
  };
  const [label, cls] = map[status] || [status || "未知", "phase"];
  return `<span class="badge ${cls}">${esc(label)}</span>`;
}

function dyTopBy(videos, field) {
  let best = null;
  for (const v of videos) {
    const val = v[field];
    if (val === null || val === undefined || !Number.isFinite(Number(val))) continue;
    if (!best || Number(val) > Number(best[field])) best = v;
  }
  return best;
}

function douyinBodyHtml(data) {
  const st = data.status || {};
  const connected = Boolean(st.connected);
  const stale = Boolean(st.freshness?.isStale);
  const db = st.localDatabase || { exists: false, lastModified: null };
  const toolbar = `
    <div class="card dy-toolbar">
      <div class="dy-toolbar-left">
        <div class="vision-line">
          <span class="badge ${connected ? (stale ? "phase" : "ok") : "danger"}">${connected ? (stale ? "MCP 已连接 · 缓存过期" : "MCP 已连接") : "MCP 未连接"}</span>
          <span class="sb-muted">数据来源：${esc(st.source || "douyin_creator MCP")} · 只读本机缓存库 ${db.exists ? `更新于 ${esc(fmtTime(db.lastModified))}` : "不存在"}</span>
        </div>
        ${st.lastSyncAt ? `<span class="sb-muted">最近同步：${esc(fmtTime(st.lastSyncAt))}（${esc(dyJobTypeLabel(st.lastSyncType))} · ${esc(st.lastSyncStatus || "—")}）${data.account?.accountId ? ` · 账号 ${esc(data.account.accountId)}` : ""}</span>` : ""}
      </div>
      <button type="button" class="btn btn-sm" id="douyinRefreshBtn" ${douyinLoading ? "disabled" : ""}>${douyinLoading ? "读取中…" : "重新读取数据"}</button>
    </div>`;

  if (!connected) {
    const metrics = [
      ["播放量", "单条作品播放次数"],
      ["点赞率", "点赞数 / 播放量"],
      ["评论率", "评论数 / 播放量"],
      ["分享率", "分享数 / 播放量"],
      ["收藏率", "收藏数 / 播放量"],
      ["完播率", "完整看完的比例"],
      ["涨粉情况", "作品带来的新增粉丝"],
    ];
    return `
      ${toolbar}
      <div class="notice danger">
        <div>
          <strong>未连接：</strong>${esc(st.detail || "douyin_creator MCP 未连接，未读取任何账号数据。")}
          在真实连接并完成同步之前，本面板<strong>不展示任何指标或改进建议</strong>，也不会生成虚假数据。
        </div>
      </div>
      <div class="card">
        <div class="card-head">
          <h3>账号历史视频表现</h3>
          <span class="badge danger">无数据（未连接）</span>
        </div>
        <table class="metrics-table">
          <thead><tr><th>指标</th><th>数值</th><th>说明</th></tr></thead>
          <tbody>
            ${metrics
              .map(
                ([name, note]) =>
                  `<tr><td>${esc(name)}</td><td class="num">—</td><td style="color: var(--faint)">无数据（未连接）· ${esc(note)}</td></tr>`,
              )
              .join("")}
          </tbody>
        </table>
      </div>
      <div class="grid grid-2">
        <div class="card">
          <div class="card-head"><h3>连接信息</h3></div>
          <dl class="kv">
            <dt>数据来源</dt><dd>${esc(st.source || "douyin_creator MCP")}</dd>
            <dt>MCP 状态</dt><dd>未连接</dd>
            <dt>本地缓存库</dt><dd>${db.exists ? `存在 · 最后更新 ${esc(fmtTime(db.lastModified))}` : "不存在"}</dd>
          </dl>
          <p class="card-sub" style="margin-top: 10px">本地缓存文件时间仅表示文件最后修改时间，不代表当前账号数据。</p>
        </div>
        <div class="card">
          <div class="card-head"><h3>后续视频改进建议</h3></div>
          <p class="card-sub" style="margin: 0">数据连接后才会基于真实表现生成建议；当前状态：<strong style="color: var(--text)">暂无建议（未连接）</strong>。</p>
        </div>
      </div>`;
  }

  const s = data.summary;
  if (!s) {
    return `${toolbar}<div class="notice danger"><div>${esc(data.error || "缓存库中没有可用的视频数据。")}</div></div>`;
  }
  const videos = data.videos || [];
  const totals = s.totals || {};
  const rates = s.rates || {};
  const avg = s.averages || {};
  const totalPlays = totals.playCount?.total ?? 0;

  const kpis = [
    ["作品数", fmtInt(s.videos), `带 video_id · 共 ${fmtInt(s.rawVideoRows)} 条原始记录`],
    ["累计播放", fmtInt(totals.playCount?.total), `${fmtInt(totals.playCount?.count)} 条有数据`],
    ["累计点赞", fmtInt(totals.likeCount?.total), `${fmtInt(totals.likeCount?.count)} 条有数据`],
    ["累计评论", fmtInt(totals.commentCount?.total), `${fmtInt(totals.commentCount?.count)} 条有数据`],
    ["累计分享", fmtInt(totals.shareCount?.total), `${fmtInt(totals.shareCount?.count)} 条有数据`],
    ["累计收藏", fmtInt(totals.collectCount?.total), `${fmtInt(totals.collectCount?.count)} 条有数据`],
    ["累计涨粉", fmtInt(totals.followerGain?.total), `${fmtInt(totals.followerGain?.count)} 条有数据`],
    ["快照记录", fmtInt(s.snapshots), "video_metric_snapshots 行数"],
  ];

  const liveFields = [
    ["playCount", "播放量"],
    ["likeCount", "点赞"],
    ["commentCount", "评论"],
    ["shareCount", "分享"],
    ["collectCount", "收藏"],
    ["followerGain", "涨粉"],
    ["completionRate", "完播率"],
    ["fiveSecondCompletionRate", "5 秒完播率"],
    ["averageWatchDurationSeconds", "平均播放时长"],
    ["exposureCount", "曝光量"],
  ];
  const liveCoverage = liveFields.map(([key, label]) => {
    const count = videos.filter((v) => typeof v[key] === "number" && Number.isFinite(v[key])).length;
    return { key, label, count, ratio: videos.length ? count / videos.length : null };
  });

  const rowsHtml = videos
    .map((v) => {
      const title = String(v.title || "").replace(/\s+/g, " ").trim();
      const missing = !v.hasSnapshot;
      return `
      <tr class="${missing ? "dy-missing" : ""}">
        <td class="dy-col-title">
          <div class="dy-video-title" title="${esc(title)}">${esc(dyShortTitle(title, 30))}</div>
          <div class="dy-video-sub">${esc(dyDate(v.publishAt))} · ${esc(dyDuration(v.durationSeconds))}${v.status ? ` · ${esc(v.status)}` : ""}${missing ? " · 无快照" : ""}</div>
        </td>
        <td class="num">${fmtInt(v.playCount)}</td>
        <td class="num">${fmtInt(v.likeCount)}</td>
        <td class="num">${fmtInt(v.commentCount)}</td>
        <td class="num">${fmtInt(v.shareCount)}</td>
        <td class="num">${fmtInt(v.collectCount)}</td>
        <td class="num">${fmtInt(v.followerGain)}</td>
        <td class="num">${fmtPct(v.completionRate)}</td>
        <td class="num">${fmtPct(v.fiveSecondCompletionRate)}</td>
        <td class="num">${fmtSeconds(v.averageWatchDurationSeconds)}</td>
        <td class="num">${fmtPct(v.likeRate)}</td>
        <td class="num">${fmtPct(v.commentRate)}</td>
        <td class="num">${fmtPct(v.interactionRate)}</td>
      </tr>`;
    })
    .join("");

  const topPlay = dyTopBy(videos, "playCount");
  const topLikeRate = dyTopBy(videos, "likeRate");
  const topInteraction = dyTopBy(videos, "interactionRate");
  const topCompletion = dyTopBy(videos, "completionRate");
  const topFiveSec = dyTopBy(videos, "fiveSecondCompletionRate");
  const topFollower = dyTopBy(videos, "followerGain");
  const completionN = avg.completionCount ?? 0;
  const fiveSecN = avg.fiveSecondCompletionCount ?? 0;
  const watchN = avg.averageWatchDurationCount ?? 0;
  const obs = [
    topPlay && `播放量最高：《${esc(dyShortTitle(topPlay.title, 22))}》${fmtInt(topPlay.playCount)} 次`,
    topLikeRate && `点赞率最高：《${esc(dyShortTitle(topLikeRate.title, 22))}》${fmtPct(topLikeRate.likeRate)}`,
    topInteraction && `互动率最高：《${esc(dyShortTitle(topInteraction.title, 22))}》${fmtPct(topInteraction.interactionRate)}`,
    topCompletion && `完播率最高（已采集 ${completionN}/${videos.length} 条）：《${esc(dyShortTitle(topCompletion.title, 22))}》${fmtPct(topCompletion.completionRate)}`,
    topFiveSec && `5 秒完播率最高（已采集 ${fiveSecN}/${videos.length} 条）：《${esc(dyShortTitle(topFiveSec.title, 22))}》${fmtPct(topFiveSec.fiveSecondCompletionRate)}`,
    topFollower && Number(topFollower.followerGain) > 0 && `单条涨粉最多：《${esc(dyShortTitle(topFollower.title, 22))}》+${fmtInt(topFollower.followerGain)}`,
    `作品播放分布：单条最高 ${fmtInt(topPlay?.playCount)} 次 / 合计 ${fmtInt(totalPlays)} 次`,
  ].filter(Boolean);

  const jobs = data.syncJobs || [];
  const jobsHtml = jobs.length
    ? `<table class="metrics-table dy-jobs-table">
        <thead><tr><th>任务</th><th>状态</th><th>完成时间</th><th>进度</th></tr></thead>
        <tbody>
          ${jobs
            .map(
              (j) => `
            <tr>
              <td>${esc(dyJobTypeLabel(j.jobType))}<div class="dy-video-sub">${esc(String(j.id || "").slice(0, 8))}</div></td>
              <td>${dyJobStatusBadge(j.status)}</td>
              <td>${esc(fmtTime(j.finishedAt || j.startedAt))}</td>
              <td>${j.progress ? `${esc(j.progress.phase || "—")} · ${fmtInt(j.progress.completed)}${j.progress.total !== null && j.progress.total !== undefined ? ` / ${fmtInt(j.progress.total)}` : ""}` : "—"}</td>
            </tr>`,
            )
            .join("")}
        </tbody>
      </table>`
    : `<p class="card-sub" style="margin:0">缓存库中没有同步任务记录。</p>`;

  return `
    ${toolbar}
    ${douyinError ? `<div class="notice danger compact"><div>刷新失败（以下为上次读取结果）：${esc(douyinError)}</div></div>` : ""}
    <div class="notice ${stale ? "warn" : ""}">
      <div>
        <strong>${stale ? "已连接，但缓存快照已过期：" : "已连接："}</strong>${esc(st.detail || "")}
        <div style="margin-top:4px">以下所有数值均直接读取自 douyin_creator MCP 的本地缓存数据库（douyin.sqlite，只读打开）；未采集或不存在的指标显示为“—”，<strong>不估算、不补零、不伪造</strong>。</div>
      </div>
    </div>
    ${
      (data.warnings || []).length
        ? `<div class="notice warn compact"><div><strong>数据质量提醒</strong><ul class="dy-warn-list">${data.warnings.map((w) => `<li>${esc(w)}</li>`).join("")}</ul></div></div>`
        : ""
    }

    <div class="dy-kpi-grid">
      ${kpis
        .map(
          ([label, value, note]) => `
        <div class="card dy-kpi">
          <span class="dy-kpi-label">${esc(label)}</span>
          <strong class="dy-kpi-value">${esc(value)}</strong>
          <span class="dy-kpi-note">${esc(note)}</span>
        </div>`,
        )
        .join("")}
    </div>

    <div class="grid grid-2">
      <div class="card">
        <div class="card-head"><h3>整体比率与均值</h3><span class="badge ok">真实快照</span></div>
        <table class="metrics-table">
          <tbody>
            <tr><td>整体点赞率（总赞 / 总播放）</td><td class="num">${fmtPct(rates.likeRate)}</td></tr>
            <tr><td>整体评论率（总评 / 总播放）</td><td class="num">${fmtPct(rates.commentRate)}</td></tr>
            <tr><td>整体分享率（总分 / 总播放）</td><td class="num">${fmtPct(rates.shareRate)}</td></tr>
            <tr><td>整体收藏率（总藏 / 总播放）</td><td class="num">${fmtPct(rates.collectRate)}</td></tr>
            <tr><td>整体互动率（赞+评+分+藏）/ 总播放</td><td class="num">${fmtPct(rates.interactionRate)}</td></tr>
            <tr><td>平均完播率</td><td class="num">${fmtPct(avg.completionRate)} <span class="dy-kpi-note">（${fmtInt(completionN)}/${videos.length} 条有数据）</span></td></tr>
            <tr><td>平均 5 秒完播率</td><td class="num">${fmtPct(avg.fiveSecondCompletionRate)} <span class="dy-kpi-note">（${fmtInt(fiveSecN)}/${videos.length} 条有数据）</span></td></tr>
            <tr><td>平均播放时长</td><td class="num">${fmtSeconds(avg.averageWatchDurationSeconds)} <span class="dy-kpi-note">（${fmtInt(watchN)}/${videos.length} 条有数据）</span></td></tr>
          </tbody>
        </table>
        <p class="mini-note" style="margin:8px 0 0">整体比率 = 各作品汇总计数相除；平均值仅对已采集该指标的作品求平均，缺失作品不补零。</p>
      </div>
      <div class="card">
        <div class="card-head"><h3>字段覆盖率（本次读取实际统计）</h3><span class="badge ${liveCoverage.some((c) => c.ratio !== null && c.ratio < 0.6) ? "phase" : "ok"}">${videos.length} 条作品</span></div>
        <div class="dy-cov-list">
          ${liveCoverage
            .map(
              (c) => `
            <div class="dy-cov-row">
              <span class="dy-cov-label">${esc(c.label)}</span>
              <div class="dy-cov-bar"><i style="width:${c.ratio === null ? 0 : Math.round(c.ratio * 100)}%"></i></div>
              <span class="dy-cov-val ${c.ratio !== null && c.ratio < 0.6 ? "low" : ""}">${fmtInt(c.count)}/${videos.length} · ${fmtPct(c.ratio, 0)}</span>
            </div>`,
            )
            .join("")}
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <h3>账号历史视频表现（${videos.length} 条真实作品快照）</h3>
        <span class="badge ok">数据来自 MCP 缓存库 · 表中可横向滚动</span>
      </div>
      <div class="dy-table-wrap">
        <table class="metrics-table dy-video-table">
          <thead>
            <tr>
              <th>作品</th><th class="num">播放</th><th class="num">点赞</th><th class="num">评论</th><th class="num">分享</th><th class="num">收藏</th><th class="num">涨粉</th>
              <th class="num">完播率</th><th class="num">5 秒完播</th><th class="num">平均播放</th><th class="num">点赞率</th><th class="num">评论率</th><th class="num">互动率</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    </div>

    <div class="grid grid-2">
      <div class="card">
        <div class="card-head"><h3>数据观察（自动汇总真实指标，非模型生成）</h3></div>
        <ul class="dy-obs-list">${obs.map((o) => `<li>${o}</li>`).join("")}</ul>
        <p class="mini-note" style="margin:8px 0 0">以上条目由当前真实快照直接排序/求和得出，仅作为复盘参考；缓存过期时请先在 MCP 中同步最新数据再判断趋势。</p>
      </div>
      <div class="card">
        <div class="card-head"><h3>同步任务记录</h3><span class="badge phase">最近 ${jobs.length} 条</span></div>
        ${jobsHtml}
        <dl class="kv" style="margin-top:10px">
          <dt>登录状态</dt><dd>${esc(st.loginStatus || "—")} · 检查于 ${esc(fmtTime(st.lastLoginCheckAt))}</dd>
          <dt>登录快照采集</dt><dd>${esc(fmtTime(st.freshness?.capturedAt))}（${st.freshness?.ageHours !== null && st.freshness?.ageHours !== undefined ? `距今约 ${Number(st.freshness.ageHours).toFixed(1)} 小时` : "—"}，TTL ${esc(st.freshness?.ttlHours ?? 24)} 小时）</dd>
          <dt>最近同步</dt><dd>${esc(dyJobTypeLabel(st.lastSyncType))} · ${esc(st.lastSyncStatus || "—")} · ${esc(fmtTime(st.lastSyncAt))}</dd>
          <dt>本地缓存库</dt><dd>${db.exists ? esc(fmtTime(db.lastModified)) : "不存在"}</dd>
          <dt>原始视频记录</dt><dd>${fmtInt(data.rawVideoRows)} 条（${fmtInt(videos.length)} 条带 video_id 纳入统计）</dd>
        </dl>
        <p class="mini-note" style="margin:8px 0 0">工作台只读本机 MCP 缓存，不主动启动浏览器自动化；如需最新数据，请在 douyin_creator MCP 中重新同步后再点击「重新读取数据」。</p>
      </div>
    </div>`;
}

async function loadDouyinData(force = false) {
  if (douyinLoading) return;
  douyinLoading = true;
  douyinError = "";
  if (force && state.view === "douyin") renderDouyin();
  try {
    const data = await api("/api/douyin/overview");
    douyinData = data;
    state.integrations = { ...(state.integrations || {}), douyin: data.status };
    renderNav();
  } catch (err) {
    douyinError = err.message;
  }
  douyinLoading = false;
  if (state.view === "douyin") {
    if (douyinError) renderDouyin();
    else renderDouyin();
  }
  if (douyinError && force) toast(`读取抖音数据失败：${douyinError}`, true);
}

function renderDouyin() {
  $("#stageEyebrow").textContent = "INTEGRATION";
  $("#stageTitle").textContent = "抖音数据";
  $("#stageDesc").textContent =
    "通过 douyin_creator MCP 读取账号历史视频的真实快照数据并做汇总统计；未连接或未采集的指标不展示、不估算、不伪造。";
  const dy = douyinData?.status || state.integrations?.douyin || {
    connected: false,
    source: "douyin_creator MCP",
    detail: "尚未获取连接状态。",
    localDatabase: { exists: false, lastModified: null },
  };
  const badge = $("#stageBadge");
  const connected = Boolean(dy.connected);
  const stale = Boolean(dy.freshness?.isStale);
  badge.textContent = connected ? (stale ? "已连接 · 缓存过期" : "已连接") : "未连接";
  badge.className = `badge ${connected ? (stale ? "phase" : "ok") : "danger"}`;

  if (!douyinData) {
    $("#stageBody").innerHTML = douyinLoading
      ? `<div class="placeholder"><div class="motion-loading"><span class="spinner"></span> 正在读取 douyin_creator MCP 真实数据…</div></div>`
      : `<div class="notice danger"><div>读取抖音数据失败：${esc(douyinError || "未知错误")}。未展示任何指标，也不会生成虚假数据。</div></div>
         <div><button type="button" class="btn btn-sm" id="douyinRetryBtn">重试读取</button></div>`;
    document.getElementById("douyinRetryBtn")?.addEventListener("click", () => loadDouyinData(true));
    if (!douyinLoading && !douyinError) loadDouyinData();
    return;
  }
  $("#stageBody").innerHTML = douyinBodyHtml(douyinData);
  document.getElementById("douyinRefreshBtn")?.addEventListener("click", () => loadDouyinData(true));
  document.getElementById("douyinRetryBtn")?.addEventListener("click", () => loadDouyinData(true));
}

/* ---------------- events ---------------- */

async function patchAsset(assetId, patch) {
  const pid = state.project?.id;
  if (!pid) return;
  try {
    const { project } = await api(`/api/projects/${pid}/assets/${assetId}`, {
      method: "PATCH",
      body: patch,
    });
    if (state.project?.id === pid) {
      state.project = project;
      setSaveState(`已保存 ${new Date().toLocaleTimeString("zh-CN", { hour12: false })}`, "ok");
      refreshMaterialsViews();
    }
  } catch (err) {
    toast(`保存失败：${err.message}`, true);
    setSaveState("保存失败", "err");
  }
}

async function handleDetailAction(action, assetId) {
  const pid = state.project?.id;
  if (!pid) return;
  const a = (state.project.assets || []).find((x) => x.id === assetId);
  if (!a) return;
  if (action === "fav") return patchAsset(assetId, { favorite: !a.favorite });
  if (action === "pending") return patchAsset(assetId, { status: a.status === "pending" ? "normal" : "pending" });
  if (action === "excluded") return patchAsset(assetId, { status: a.status === "excluded" ? "normal" : "excluded" });
  if (action === "normal") return patchAsset(assetId, { status: "normal" });
  if (action === "remove") {
    const ok = window.confirm(`从项目移除「${a.filename}」的引用？\n只删除项目中的引用，不会删除原始文件或缓存文件。`);
    if (!ok) return;
    try {
      const { project } = await api(`/api/projects/${pid}/assets/${assetId}`, { method: "DELETE" });
      if (state.project?.id === pid) {
        state.project = project;
        if (materialsState.selectedId === assetId) materialsState.selectedId = null;
        setSaveState(`已保存 ${new Date().toLocaleTimeString("zh-CN", { hour12: false })}`, "ok");
        pushImportLog("info", `已移除引用（源文件保留）：${a.filename}`);
        refreshMaterialsViews();
      }
    } catch (err) {
      toast(`移除失败：${err.message}`, true);
    }
  }
}

async function onMaterialsClick(e) {
  const t = e.target;
  if (!t || !state.project) return;
  if (t.closest("#pickFilesBtn") || t.closest("#assetDropzone")) {
    const input = document.getElementById("assetFileInput");
    if (input) input.click();
    return;
  }
  if (t.closest("#renameBtn")) {
    const input = document.getElementById("renameInput");
    const name = input?.value.trim();
    if (!name) return toast("项目名称不能为空", true);
    await patchProject({ name });
    return;
  }
  const aspectBtn = t.closest("[data-aspect]");
  if (aspectBtn) {
    const aspectRatio = aspectBtn.dataset.aspect;
    if (aspectRatio === state.project?.settings?.aspectRatio) return;
    await patchProject({ settings: { aspectRatio } });
    return;
  }
  const favBtn = t.closest("[data-fav]");
  if (favBtn) {
    e.stopPropagation();
    const a = (state.project.assets || []).find((x) => x.id === favBtn.dataset.fav);
    if (a) await patchAsset(a.id, { favorite: !a.favorite });
    return;
  }
  const kindTab = t.closest("[data-material-kind]");
  if (kindTab) {
    materialsState.type = kindTab.dataset.materialKind;
    refreshMaterialsViews();
    return;
  }
  const filterBtn = t.closest("[data-filter-dim]");
  if (filterBtn) {
    materialsState[filterBtn.dataset.filterDim] = filterBtn.dataset.filterValue;
    refreshMaterialsViews();
    return;
  }
  const actionBtn = t.closest("[data-detail-action]");
  if (actionBtn) {
    await handleDetailAction(actionBtn.dataset.detailAction, actionBtn.dataset.assetId);
    return;
  }
  const card = t.closest(".asset-card");
  if (card) {
    materialsState.selectedId = card.dataset.assetId;
    renderGrid();
    renderDetailPanel();
  }
}

function bindStageEvents(stageId) {
  if (stageId === "materials") bindMaterialsEvents();
  else if (stageId === "analysis") bindAnalysisEvents();
  else if (stageId === "storyboard") bindStoryboardEvents();
  else if (stageId === "motion") {
    bindMotionEvents();
    ensureMotionCatalog();
  } else if (stageId === "production") {
    bindProductionEvents();
    ensureMotionCatalog();
    ensureProductionPolling();
  } else if (stageId === "audio") {
    bindAudioEvents();
    ensureAudioData();
  } else if (stageId === "delivery") {
    bindDeliveryEvents();
    ensureMotionCatalog();
    refreshDeliveryInfo();
    ensureProductionPolling();
  } else if (stageId === "promo") {
    bindPromoEvents();
    stopProductionPolling();
    ensurePromoInfo();
  }
}

function stopProductionPolling() {
  if (productionPollTimer) {
    clearInterval(productionPollTimer);
    productionPollTimer = null;
  }
}

function ensureProductionPolling() {
  const p = state.project;
  if (!p) return;
  const running = (p.production?.jobs || []).some((j) => j.status === "running");
  if (!running) {
    stopProductionPolling();
    return;
  }
  if (productionPollTimer) return;
  const pid = p.id;
  productionPollTimer = setInterval(async () => {
    const cur = state.project;
    if (!cur || cur.id !== pid || (cur.stage !== "production" && cur.stage !== "delivery") || state.view !== "stage") {
      stopProductionPolling();
      return;
    }
    try {
      const data = await api(`/api/projects/${encodeURIComponent(pid)}/production`);
      if (!state.project || state.project.id !== pid) {
        stopProductionPolling();
        return;
      }
      const nowRunning = (data.production.jobs || []).some((j) => j.status === "running");
      state.project.production = data.production;
      if (nowRunning) {
        const panel = document.getElementById("productionJobsPanel");
        if (panel) panel.innerHTML = productionJobsInner(data.production);
      } else {
        stopProductionPolling();
        const { project } = await api(`/api/projects/${encodeURIComponent(pid)}`);
        if (!state.project || state.project.id !== pid) return;
        state.project = project;
        state.projects = state.projects
          .map((x) => (x.id === project.id ? { ...x, ...summarizeClient(project) } : x))
          .sort(sortProjects);
        if ((state.project.stage === "production" || state.project.stage === "delivery") && state.view === "stage") renderStage();
        const jobs = project.production?.jobs || [];
        const last = jobs[jobs.length - 1];
        if (last?.status === "done") toast("制作完成，成片已生成");
        else if (last?.status === "error") toast(`制作失败：${last.error || "未知错误"}`, true);
      }
    } catch {
      // 网络抖动时保持轮询，等待下一次刷新
    }
  }, 700);
}

async function startProductionRender() {
  if (!state.project || productionState.starting) return;
  const pid = state.project.id;
  if ((state.project.production?.jobs || []).some((j) => j.status === "running")) return;
  if (productionState.overlayAnimation && !state.project.motion?.selectedId) {
    productionState.startError = "已勾选动画合成，但还没有选择动画组合，请先到「动画制作」选择";
    renderStage();
    return;
  }
  productionState.starting = true;
  productionState.startError = "";
  productionState.previewKey = "final";
  renderStage();
  try {
    const data = await api(`/api/projects/${encodeURIComponent(pid)}/production/render`, {
      method: "POST",
      body: {
        options: {
          burnSubtitles: productionState.burnSubtitles,
          overlayAnimation: productionState.overlayAnimation,
          animationId: productionState.overlayAnimation ? state.project.motion?.selectedId : null,
          animationOpacity: productionState.animationOpacity,
        },
      },
    });
    if (state.project?.id === pid) state.project.production = data.production;
    toast("制作任务已开始，正在后台执行");
  } catch (err) {
    productionState.startError = err.message;
    toast(`无法开始制作：${err.message}`, true);
  }
  productionState.starting = false;
  if (state.project?.id === pid && state.project.stage === "production" && state.view === "stage") renderStage();
  ensureProductionPolling();
}

function bindProductionEvents() {
  const body = $("#stageBody");
  if (body.dataset.productionBound === "1") return;
  body.dataset.productionBound = "1";

  body.addEventListener("click", async (e) => {
    if (!state.project) return;
    const aspectBtn = e.target.closest("[data-prod-aspect]");
    if (aspectBtn) {
      const v = aspectBtn.dataset.prodAspect;
      if ((state.project.settings?.aspectRatio || "9:16") !== v) {
        await patchProject({ settings: { aspectRatio: v } });
      }
      return;
    }
    const pvBtn = e.target.closest("[data-prod-preview]");
    if (pvBtn) {
      productionState.previewKey = pvBtn.dataset.prodPreview;
      renderStage();
      return;
    }
    if (e.target.closest("#prodStartBtn")) {
      await startProductionRender();
    }
  });

  body.addEventListener("change", async (e) => {
    if (!state.project) return;
    const t = e.target;
    if (t.id === "prodBurnSubtitles") {
      productionState.burnSubtitles = t.checked;
      return;
    }
    if (t.id === "prodOverlayAnimation") {
      productionState.overlayAnimation = t.checked;
      renderStage();
      return;
    }
    if (t.id === "prodAnimOpacity") {
      productionState.animationOpacity = Math.min(1, Math.max(0.05, Number(t.value) || 1));
      const v = document.getElementById("prodAnimOpacityVal");
      if (v) v.textContent = `${Math.round(productionState.animationOpacity * 100)}%`;
      return;
    }
    if (t.id === "prodFpsSelect") {
      const fps = Number(t.value);
      if ((Number(state.project.settings?.fps) || 30) !== fps) {
        await patchProject({ settings: { fps } });
      }
    }
  });

  body.addEventListener("input", (e) => {
    if (e.target.id === "prodAnimOpacity") {
      const v = document.getElementById("prodAnimOpacityVal");
      if (v) v.textContent = `${Math.round((Number(e.target.value) || 1) * 100)}%`;
    }
  });
}

async function patchAudioSource(shotId, patch) {
  if (!state.project) return;
  const pid = state.project.id;
  try {
    const data = await api(
      `/api/projects/${encodeURIComponent(pid)}/audio/source/${encodeURIComponent(shotId)}`,
      { method: "PATCH", body: patch },
    );
    if (state.project?.id !== pid) return;
    state.project = data.project;
    audioState.data = data.audio;
    audioState.error = "";
    if (state.project.stage === "audio") renderStage();
  } catch (err) {
    toast(`更新原声音轨失败：${err.message}`, true);
    if (state.project?.id === pid && state.project.stage === "audio") renderStage();
  }
}

async function patchAudioTrack(trackId, patch) {
  if (!state.project) return;
  const pid = state.project.id;
  try {
    const data = await api(`/api/projects/${encodeURIComponent(pid)}/audio/tracks/${encodeURIComponent(trackId)}`, {
      method: "PATCH",
      body: patch,
    });
    if (state.project?.id !== pid) return;
    state.project = data.project;
    audioState.data = data.audio;
    audioState.error = "";
    if (state.project.stage === "audio") renderStage();
  } catch (err) {
    toast(`更新音轨失败：${err.message}`, true);
    if (state.project?.id === pid && state.project.stage === "audio") renderStage();
  }
}

async function deleteAudioTrack(trackId) {
  if (!state.project) return;
  const pid = state.project.id;
  try {
    const data = await api(`/api/projects/${encodeURIComponent(pid)}/audio/tracks/${encodeURIComponent(trackId)}`, {
      method: "DELETE",
    });
    if (state.project?.id !== pid) return;
    state.project = data.project;
    audioState.data = data.audio;
    toast("已移除该音轨引用（项目内音频文件仍保留）");
    if (state.project.stage === "audio") renderStage();
  } catch (err) {
    toast(`移除音轨失败：${err.message}`, true);
  }
}

async function uploadAudioTrack(file) {
  if (!state.project || audioState.uploading) return;
  const pid = state.project.id;
  audioState.uploading = true;
  audioState.uploadError = "";
  if (state.project.stage === "audio") renderStage();
  try {
    const res = await fetch(`/api/projects/${encodeURIComponent(pid)}/audio/import?filename=${encodeURIComponent(file.name)}`, {
      method: "POST",
      headers: { "Content-Type": "application/octet-stream" },
      body: file,
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error(data?.error || `导入失败（${res.status}）`);
    if (state.project?.id !== pid) {
      audioState.uploading = false;
      return;
    }
    state.project = data.project;
    audioState.data = data.audio;
    toast(`已添加音轨「${data.track.name}」，可随时开关、调节或移除`);
  } catch (err) {
    audioState.uploadError = err.message;
    toast(`导入音频失败：${err.message}`, true);
  }
  audioState.uploading = false;
  if (state.project?.id === pid && state.project.stage === "audio") renderStage();
}

async function runAudioMix() {
  if (!state.project || audioState.mixing) return;
  const pid = state.project.id;
  audioState.mixing = true;
  audioState.mixError = "";
  if (state.project.stage === "audio") renderStage();
  try {
    const data = await api(`/api/projects/${encodeURIComponent(pid)}/audio/mix`, { method: "POST", body: {} });
    if (state.project?.id !== pid) {
      audioState.mixing = false;
      return;
    }
    state.project = data.project;
    audioState.data = data.audio;
    toast(`混音已生成：${data.audio.mix.trackCount} 条启用音轨 · 独立音轨 ${data.audio.stems.length} 条`);
  } catch (err) {
    audioState.mixError = err.message;
    toast(`混音失败：${err.message}`, true);
  }
  audioState.mixing = false;
  if (state.project?.id === pid && state.project.stage === "audio") renderStage();
}

function bindAudioEvents() {
  const body = $("#stageBody");
  if (body.dataset.audioBound === "1") return;
  body.dataset.audioBound = "1";

  body.addEventListener("click", async (e) => {
    if (!state.project) return;
    const del = e.target.closest("[data-audio-track-delete]");
    if (del) {
      await deleteAudioTrack(del.dataset.audioTrackDelete);
      return;
    }
    if (e.target.closest("#audioImportBtn")) {
      if (!audioState.uploading && !audioState.mixing) document.getElementById("audioFileInput")?.click();
      return;
    }
    if (e.target.closest("#audioMixBtn")) {
      await runAudioMix();
      return;
    }
    if (e.target.closest("#audioRetryBtn")) {
      await ensureAudioData(true);
    }
  });

  body.addEventListener("input", (e) => {
    const t = e.target;
    if (t.matches?.("[data-audio-source-volume],[data-audio-track-volume]")) {
      const label = t.closest(".at-vol")?.querySelector("[data-audio-vol-label]");
      if (label) label.textContent = `${Math.round(Number(t.value) * 100)}%`;
    }
  });

  body.addEventListener("change", async (e) => {
    if (!state.project) return;
    const t = e.target;
    if (t.id === "audioFileInput") {
      const file = t.files && t.files[0];
      t.value = "";
      if (file) await uploadAudioTrack(file);
      return;
    }
    if (t.matches?.("[data-audio-source-toggle]")) {
      await patchAudioSource(t.dataset.audioSourceToggle, { enabled: t.checked });
      return;
    }
    if (t.matches?.("[data-audio-source-volume]")) {
      await patchAudioSource(t.dataset.audioSourceVolume, { volume: Number(t.value) });
      return;
    }
    if (t.matches?.("[data-audio-source-fadein]")) {
      const v = Number(t.value);
      if (!Number.isFinite(v) || v < 0 || v > 10) {
        toast("淡入时长需在 0–10 秒之间", true);
        renderStage();
        return;
      }
      await patchAudioSource(t.dataset.audioSourceFadein, { fadeIn: v });
      return;
    }
    if (t.matches?.("[data-audio-source-fadeout]")) {
      const v = Number(t.value);
      if (!Number.isFinite(v) || v < 0 || v > 10) {
        toast("淡出时长需在 0–10 秒之间", true);
        renderStage();
        return;
      }
      await patchAudioSource(t.dataset.audioSourceFadeout, { fadeOut: v });
      return;
    }
    if (t.matches?.("[data-audio-track-fadein]")) {
      const v = Number(t.value);
      if (!Number.isFinite(v) || v < 0 || v > 10) {
        toast("淡入时长需在 0–10 秒之间", true);
        renderStage();
        return;
      }
      await patchAudioTrack(t.dataset.audioTrackFadein, { fadeIn: v });
      return;
    }
    if (t.matches?.("[data-audio-track-fadeout]")) {
      const v = Number(t.value);
      if (!Number.isFinite(v) || v < 0 || v > 10) {
        toast("淡出时长需在 0–10 秒之间", true);
        renderStage();
        return;
      }
      await patchAudioTrack(t.dataset.audioTrackFadeout, { fadeOut: v });
      return;
    }
    if (t.matches?.("[data-audio-track-toggle]")) {
      await patchAudioTrack(t.dataset.audioTrackToggle, { enabled: t.checked });
      return;
    }
    if (t.matches?.("[data-audio-track-volume]")) {
      await patchAudioTrack(t.dataset.audioTrackVolume, { volume: Number(t.value) });
      return;
    }
    if (t.matches?.("[data-audio-track-loop]")) {
      await patchAudioTrack(t.dataset.audioTrackLoop, { loop: t.checked });
      return;
    }
    if (t.matches?.("[data-audio-track-offset]")) {
      const v = Number(t.value);
      if (!Number.isFinite(v) || v < 0 || v > 600) {
        toast("起始时间需在 0–600 秒之间", true);
        renderStage();
        return;
      }
      await patchAudioTrack(t.dataset.audioTrackOffset, { offset: v });
    }
  });
}

function motionIframe() {
  const f = document.getElementById("motionPreviewFrame");
  return f && f.contentWindow ? f : null;
}

function motionSend(cmd) {
  const f = motionIframe();
  if (!f) return false;
  try {
    f.contentWindow.postMessage({ source: "ai-studio-host", type: "motion:cmd", ...cmd }, "*");
    return true;
  } catch {
    return false;
  }
}

function setMotionPlayIcon(playing) {
  const b = document.getElementById("mpPlayBtn");
  if (b) b.innerHTML = playing ? MP_ICON.pause : MP_ICON.play;
}

function updateMotionPreviewUI(info) {
  if (!info || info.id !== motionState.selectedId) return;
  const total = Math.max(1, Number(info.durationInFrames) || 1);
  const fps = Number(info.fps) || 30;
  const frame = Math.min(Math.max(0, Math.round(Number(info.frame) || 0)), total - 1);
  motionState.frame = frame;
  motionState.playing = Boolean(info.playing);
  motionState.previewInfo = info;
  const scrub = document.getElementById("mpScrub");
  if (scrub) {
    if (Number(scrub.max) !== total - 1) scrub.max = String(total - 1);
    if (performance.now() > (motionState.scrubHoldUntil || 0)) scrub.value = String(frame);
  }
  const time = document.getElementById("mpTime");
  if (time) time.textContent = `${motionFmtTime(frame, fps)} / ${motionFmtTime(total - 1, fps)} · F ${frame + 1}/${total}`;
  setMotionPlayIcon(motionState.playing);
}

function onMotionPreviewMessage(e) {
  const d = e.data;
  if (!d || d.source !== "ai-studio-preview" || d.type !== "motion:state") return;
  if (state.view !== "stage" || state.project?.stage !== "motion") return;
  if (d.id !== motionState.selectedId) return;
  updateMotionPreviewUI(d);
}
window.addEventListener("message", onMotionPreviewMessage);

function motionStep(delta) {
  const sel = selectedMotionComp();
  if (!sel) return;
  const total = Math.max(1, Number(sel.durationInFrames) || 1);
  const nf = Math.min(Math.max(0, Math.round(motionState.frame || 0) + delta), total - 1);
  motionSend({ cmd: "step", delta });
  updateMotionPreviewUI({ id: sel.id, frame: nf, playing: false, durationInFrames: total, fps: sel.fps });
}

function motionSeek(frame) {
  const sel = selectedMotionComp();
  if (!sel) return;
  const total = Math.max(1, Number(sel.durationInFrames) || 1);
  const nf = Math.min(Math.max(0, Math.round(Number(frame) || 0)), total - 1);
  motionSend({ cmd: "seek", frame: nf });
  updateMotionPreviewUI({ id: sel.id, frame: nf, playing: motionState.playing, durationInFrames: total, fps: sel.fps });
}

function refreshMotionMarkersDom() {
  const list = document.getElementById("mpMarkerList");
  const markers = motionMarkers();
  if (list) list.innerHTML = motionMarkersHtml(markers);
  const kv = document.getElementById("mpKvMarkers");
  if (kv) kv.textContent = `${markers.length} 个`;
}

async function saveMotionMarkers(markers, okMsg) {
  if (!state.project || state.busy) return false;
  const pid = state.project.id;
  const base = motionProjectBase();
  state.busy = true;
  setSaveState("保存中…");
  try {
    const { project } = await api(`/api/projects/${encodeURIComponent(pid)}`, {
      method: "PATCH",
      body: { patch: { motion: { ...base, markers } } },
    });
    if (state.project?.id !== pid) return false;
    state.project = project;
    state.projects = state.projects.map((p) => (p.id === project.id ? { ...p, ...summarizeClient(project) } : p)).sort(sortProjects);
    setSaveState(`已保存 ${new Date().toLocaleTimeString("zh-CN", { hour12: false })}`, "ok");
    renderProjectSelect();
    renderNav();
    refreshMotionMarkersDom();
    if (okMsg) toast(okMsg);
    return true;
  } catch (err) {
    setSaveState("保存失败", "err");
    toast(`保存失败：${err.message}`, true);
    return false;
  } finally {
    state.busy = false;
  }
}

async function addMotionMarker() {
  if (!state.project || state.busy) return;
  const sel = selectedMotionComp();
  if (!sel) {
    toast("请先选择一个动画组合", true);
    return;
  }
  const note = String(motionState.markerNote || "").trim();
  if (!note) {
    toast("先写一句批注，再标记当前帧", true);
    document.getElementById("mpMarkerNote")?.focus();
    return;
  }
  const total = Math.max(1, Number(sel.durationInFrames) || 1);
  const frame = Math.min(Math.max(0, Math.round(motionState.frame || 0)), total - 1);
  const marker = {
    id: `mk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    frame,
    time: Number((frame / (Number(sel.fps) || 30)).toFixed(2)),
    note: note.slice(0, 60),
    compId: sel.id,
    createdAt: new Date().toISOString(),
  };
  const markers = [...motionMarkers(), marker].sort((a, b) => a.frame - b.frame);
  const ok = await saveMotionMarkers(markers, `已标记第 ${frame + 1} 帧，批注已保存到项目`);
  if (ok) {
    motionState.markerNote = "";
    const el = document.getElementById("mpMarkerNote");
    if (el) el.value = "";
  }
}

async function deleteMotionMarker(mid) {
  if (!state.project || state.busy) return;
  const markers = motionMarkers().filter((m) => m.id !== mid);
  await saveMotionMarkers(markers, "已删除帧标记");
}

function bindMotionEvents() {
  const body = $("#stageBody");
  if (body.dataset.motionBound === "1") return;
  body.dataset.motionBound = "1";

  body.addEventListener("click", async (e) => {
    if (!state.project) return;
    const compBtn = e.target.closest("[data-motion-id]");
    if (compBtn) {
      await selectMotionComposition(compBtn.dataset.motionId);
      return;
    }
    const groupBtn = e.target.closest("[data-motion-group]");
    if (groupBtn) {
      motionState.group = groupBtn.dataset.motionGroup;
      renderStage();
      return;
    }
    const bgBtn = e.target.closest("[data-motion-bg]");
    if (bgBtn) {
      const next = bgBtn.dataset.motionBg;
      if (motionState.bg !== next && MP_BG_LABEL[next]) {
        motionState.bg = next;
        motionSend({ cmd: "bg", value: next });
        body.querySelectorAll("[data-motion-bg]").forEach((b) => b.classList.toggle("active", b.dataset.motionBg === next));
        const kv = document.getElementById("mpKvBg");
        if (kv) kv.textContent = MP_BG_LABEL[next];
        toast(`预览底色已切换为「${MP_BG_LABEL[next]}」`);
      }
      return;
    }
    const speedBtn = e.target.closest("[data-mp-speed]");
    if (speedBtn) {
      const v = Number(speedBtn.dataset.mpSpeed);
      if (MP_SPEEDS.includes(v)) {
        motionState.speed = v;
        motionSend({ cmd: "speed", value: v });
        body.querySelectorAll("[data-mp-speed]").forEach((b) => b.classList.toggle("active", Number(b.dataset.mpSpeed) === v));
        const kv = document.getElementById("mpKvSpeed");
        if (kv) kv.textContent = `${v}×`;
        toast(`预览速度已切换为 ${v}×`);
      }
      return;
    }
    if (e.target.closest("#mpPlayBtn")) {
      motionSend({ cmd: "toggle" });
      return;
    }
    if (e.target.closest("#mpStepBackBtn")) {
      motionStep(-1);
      return;
    }
    if (e.target.closest("#mpStepFwdBtn")) {
      motionStep(1);
      return;
    }
    if (e.target.closest("#mpAddMarkerBtn")) {
      await addMotionMarker();
      return;
    }
    const delMarkerBtn = e.target.closest("[data-mp-marker-del]");
    if (delMarkerBtn) {
      e.stopPropagation();
      await deleteMotionMarker(delMarkerBtn.dataset.mpMarkerDel);
      return;
    }
    const markerChip = e.target.closest("[data-mp-marker]");
    if (markerChip) {
      const m = motionMarkers().find((x) => x.id === markerChip.dataset.mpMarker);
      if (m) motionSeek(m.frame);
      return;
    }
    const aeBtn = e.target.closest("[data-motion-ae]");
    if (aeBtn) {
      if (motionState.generating) return;
      const add = aeBtn.dataset.motionAe || "";
      const cur = String(motionState.prompt || "").trim();
      motionState.prompt = (cur ? `${cur.replace(/[；;。]\s*$/, "")}；${add}` : add).slice(0, 600);
      motionState.genError = "";
      const ta = document.getElementById("motionPrompt");
      if (ta) {
        ta.value = motionState.prompt;
        ta.focus();
      }
      return;
    }
    const presetBtn = e.target.closest("[data-motion-preset]");
    if (presetBtn) {
      if (motionState.generating) return;
      motionState.prompt = presetBtn.dataset.motionPreset;
      motionState.genError = "";
      const ta = document.getElementById("motionPrompt");
      if (ta) ta.value = motionState.prompt;
      return;
    }
    if (e.target.closest("#motionReloadBtn")) {
      motionState.reloadKey = Date.now();
      motionState.frame = 0;
      motionState.playing = false;
      renderStage();
      return;
    }
    if (e.target.closest("#motionGenerateBtn")) {
      await generateMotionComponent();
      return;
    }
    if (e.target.closest("#motionRetryCatalogBtn")) {
      await ensureMotionCatalog(true);
    }
  });

  body.addEventListener("input", (e) => {
    if (e.target.id === "motionPrompt") {
      motionState.prompt = e.target.value;
      return;
    }
    if (e.target.id === "mpScrub") {
      const sel = selectedMotionComp();
      if (!sel) return;
      const total = Math.max(1, Number(sel.durationInFrames) || 1);
      const f = Math.min(Math.max(0, Number(e.target.value) || 0), total - 1);
      motionState.scrubHoldUntil = performance.now() + 280;
      motionSend({ cmd: "seek", frame: f });
      updateMotionPreviewUI({ id: sel.id, frame: f, playing: false, durationInFrames: total, fps: sel.fps });
      return;
    }
    if (e.target.id === "mpMarkerNote") {
      motionState.markerNote = e.target.value;
    }
  });

  body.addEventListener("keydown", (e) => {
    if (state.project?.stage !== "motion") return;
    const tag = e.target?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
      if (e.target.id === "mpMarkerNote" && e.key === "Enter") {
        e.preventDefault();
        addMotionMarker();
      }
      return;
    }
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      motionStep(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      motionStep(1);
    }
  });

  body.addEventListener("change", (e) => {
    if (e.target.id === "motionDuration") {
      const v = Number(e.target.value);
      motionState.durationSeconds = Number.isFinite(v) ? Math.min(15, Math.max(1, v)) : 4;
    } else if (e.target.id === "motionSize") {
      motionState.size = e.target.value;
    }
  });
}

function bindMaterialsEvents() {
  const body = $("#stageBody");
  if (body.dataset.materialsBound === "1") return;
  body.dataset.materialsBound = "1";

  body.addEventListener("click", onMaterialsClick);

  body.addEventListener("input", (e) => {
    if (e.target.id === "assetSearch") {
      materialsState.query = e.target.value;
      renderGrid();
    }
  });

  body.addEventListener("change", async (e) => {
    if (e.target.id === "fpsSelect") {
      await patchProject({ settings: { fps: Number(e.target.value) } });
      return;
    }
    if (e.target.id === "assetFileInput") {
      const files = Array.from(e.target.files || []);
      e.target.value = "";
      enqueueFiles(files);
    }
  });

  body.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.id === "renameInput") {
      const btn = document.getElementById("renameBtn");
      if (btn) btn.click();
      return;
    }
    if (e.key === "Enter" || e.key === " ") {
      if (e.target.id === "assetDropzone") {
        e.preventDefault();
        document.getElementById("assetFileInput")?.click();
      } else if (e.target.classList?.contains("asset-card")) {
        e.preventDefault();
        materialsState.selectedId = e.target.dataset.assetId;
        renderGrid();
        renderDetailPanel();
      }
    }
  });

  const clearDrag = () => {
    const dz = document.getElementById("assetDropzone");
    if (dz) dz.classList.remove("drag-over");
  };
  body.addEventListener("dragover", (e) => {
    const hasFiles = Array.from(e.dataTransfer?.types || []).includes("Files");
    if (!hasFiles) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
    const dz = document.getElementById("assetDropzone");
    if (dz) dz.classList.add("drag-over");
  });
  body.addEventListener("dragleave", (e) => {
    if (!body.contains(e.relatedTarget)) clearDrag();
  });
  body.addEventListener("drop", (e) => {
    e.preventDefault();
    clearDrag();
    const files = e.dataTransfer?.files;
    if (files && files.length) enqueueFiles(files);
  });
}

function bindAnalysisEvents() {
  const body = $("#stageBody");
  if (body.dataset.analysisBound === "1") return;
  body.dataset.analysisBound = "1";

  body.addEventListener("click", (e) => {
    if (!state.project) return;
    const analyzeBtn = e.target.closest("[data-analyze]");
    if (analyzeBtn) {
      if (analysisState.running) {
        toast("正在分析中，请等待当前任务完成", true);
        return;
      }
      const id = analyzeBtn.dataset.analyze;
      const a = (state.project.assets || []).find((x) => x.id === id);
      if (!a) return;
      runAnalysisQueue([id], { force: a.analysis?.status === "done" });
      return;
    }
    const bulkBtn = e.target.closest("[data-analysis-bulk]");
    if (bulkBtn) {
      if (analysisState.running) return;
      setAllAssetsSelected(bulkBtn.dataset.analysisBulk === "select-all");
      return;
    }
    if (e.target.closest("#analyzeAllBtn")) {
      if (analysisState.running) return;
      const todo = (state.project.assets || []).filter((a) => a.analysis?.status !== "done").map((a) => a.id);
      if (!todo.length) {
        toast("所有素材都已完成分析；如需更新请对单个素材点击「重新分析」");
        return;
      }
      runAnalysisQueue(todo, { force: false });
    }
  });

  body.addEventListener("change", (e) => {
    if (e.target.matches?.("[data-analysis-select]")) {
      toggleAssetSelected(e.target.dataset.analysisSelect, e.target.checked);
    }
  });
}

function bindStoryboardEvents() {
  const body = $("#stageBody");
  if (body.dataset.storyboardBound === "1") return;
  body.dataset.storyboardBound = "1";

  const setShotPreviewLive = () => {
    const sub = document.getElementById("shotPreviewSubtitle");
    const anim = document.getElementById("shotPreviewAnim");
    const trans = document.getElementById("shotPreviewTrans");
    const desc = document.getElementById("shotPreviewDesc");
    const range = document.getElementById("shotPreviewRange");
    const durEl = document.getElementById("shotPreviewDur");
    const start = Number(document.getElementById("shotStart")?.value);
    const end = Number(document.getElementById("shotEnd")?.value);
    const subVal = document.getElementById("shotSubtitle")?.value.trim() || "";
    const animVal = document.getElementById("shotAnim")?.value.trim() || "";
    const transVal = document.getElementById("shotTrans")?.value.trim() || "";
    const descVal = document.getElementById("shotDesc")?.value.trim() || "（无画面描述）";
    if (sub) {
      sub.textContent = subVal;
      sub.hidden = !subVal;
    }
    if (anim) {
      anim.textContent = `动画：${animVal}`;
      anim.hidden = !animVal;
    }
    if (trans) {
      trans.textContent = `转场：${transVal}`;
      trans.hidden = !transVal;
    }
    if (desc) desc.textContent = `画面：${descVal.length > 46 ? descVal.slice(0, 46) + "…" : descVal}`;
    if (Number.isFinite(start) && Number.isFinite(end)) {
      if (range) range.textContent = `${start.toFixed(2)}s → ${end.toFixed(2)}s`;
      if (durEl) {
        const ratio = state.project?.settings?.aspectRatio || "9:16";
        durEl.textContent = `${ratio} · ${Math.max(0, end - start).toFixed(2)}s`;
      }
    }
  };

  const hideDropLine = () => {
    const line = document.getElementById("tlDropLine");
    if (line) line.hidden = true;
  };

  body.addEventListener("pointerdown", tlPointerDown);
  window.addEventListener("resize", tlFitHeight);

  body.addEventListener("click", async (e) => {
    if (!state.project) return;
    const hit = (sel) => e.target.closest(sel);
    if (hit("#generateStoryboardBtn")) {
      await generateStoryboard();
      return;
    }
    if (hit("#edPlayBtn")) return tlTogglePlay();
    if (hit("#edPrevBtn")) return tlJumpShot(-1);
    if (hit("#edNextBtn")) return tlJumpShot(1);
    if (hit("#edMuteBtn")) {
      storyboardState.muted = !storyboardState.muted;
      const video = document.getElementById("edVideo");
      if (video) video.muted = storyboardState.muted;
      tlPaintMute();
      return;
    }
    const filter = hit("[data-bin-filter]");
    if (filter) {
      storyboardState.binFilter = filter.dataset.binFilter;
      document.getElementById("edBinCard").innerHTML = tlBinHtml();
      return;
    }
    const add = hit("[data-bin-add]");
    if (add) {
      e.preventDefault();
      await tlAddAsset(add.dataset.binAdd);
      return;
    }
    if (hit("#tlUndoBtn")) return tlUndo();
    if (hit("#tlRedoBtn")) return tlRedo();
    if (hit("#tlSplitBtn")) return tlSplit();
    if (hit("#tlDeleteBtn")) return tlDeleteSelected();
    if (hit("#tlSnapBtn")) {
      storyboardState.snap = !storyboardState.snap;
      document.getElementById("tlSnapBtn").classList.toggle("on", storyboardState.snap);
      return;
    }
    if (hit("#tlZoomOutBtn")) return tlSetPps(storyboardState.pps / 1.4);
    if (hit("#tlZoomInBtn")) return tlSetPps(storyboardState.pps * 1.4);
    if (hit("#tlZoomFitBtn")) return tlZoomFit();
    const applyBtn = hit("#applyShotBtn");
    if (applyBtn) {
      await applyShotEdit(applyBtn.dataset.shotId);
      return;
    }
    if (hit("#shotReplaceBtn")) {
      storyboardState.replaceOpen = !storyboardState.replaceOpen;
      document.getElementById("shotReplaceList")?.classList.toggle("hidden", !storyboardState.replaceOpen);
      return;
    }
    const replace = hit("[data-shot-replace]");
    if (replace) {
      await tlReplaceAsset(document.getElementById("applyShotBtn")?.dataset.shotId, replace.dataset.shotReplace);
      return;
    }
    if (hit("#shotDeleteBtn")) return tlDeleteSelected();
  });

  body.addEventListener("input", (e) => {
    if (e.target.matches?.("[data-preview]")) setShotPreviewLive();
  });

  window.addEventListener("keydown", (e) => {
    if (!tlActive()) return;
    const t = e.target;
    if (t && (t.matches?.("input, textarea, select") || t.isContentEditable)) return;
    const mod = e.ctrlKey || e.metaKey;
    const key = String(e.key || "").toLowerCase();
    if (mod && key === "z") {
      e.preventDefault();
      if (e.shiftKey) tlRedo();
      else tlUndo();
      return;
    }
    if (mod && key === "y") {
      e.preventDefault();
      tlRedo();
      return;
    }
    if (e.key === " ") {
      e.preventDefault();
      tlTogglePlay();
      return;
    }
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      tlDeleteSelected();
      return;
    }
    if (key === "s" && !mod) return tlSplit();
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const frame = 1 / (Number(state.project?.settings?.fps) || 30);
      tlSeek(storyboardState.playhead + (e.key === "ArrowRight" ? frame : -frame));
    }
  });

  body.addEventListener("dragstart", (e) => {
    const item = e.target.closest?.(".ed-bin-item");
    if (!item) return;
    storyboardState.binDrag = item.dataset.binId;
    try {
      e.dataTransfer.effectAllowed = "copy";
      e.dataTransfer.setData("text/plain", item.dataset.binId);
    } catch {}
  });

  body.addEventListener("dragover", (e) => {
    if (!storyboardState.binDrag || !e.target.closest?.("#tlTrack")) return;
    e.preventDefault();
    try {
      e.dataTransfer.dropEffect = "copy";
    } catch {}
    tlShowDropLine(tlDropIndex(tlPointerX(e)));
  });

  body.addEventListener("drop", async (e) => {
    const id = storyboardState.binDrag;
    if (!id || !e.target.closest?.("#tlTrack")) return;
    e.preventDefault();
    storyboardState.binDrag = null;
    const target = tlShowDropLine(tlDropIndex(tlPointerX(e)));
    hideDropLine();
    await tlAddAsset(id, target ?? null);
  });

  body.addEventListener("dragend", () => {
    storyboardState.binDrag = null;
    hideDropLine();
  });
}

async function patchProject(patch) {
  if (!state.project || state.busy) return;
  state.busy = true;
  setSaveState("保存中…");
  try {
    const { project } = await api(`/api/projects/${encodeURIComponent(state.project.id)}`, {
      method: "PATCH",
      body: { patch },
    });
    state.project = project;
    state.projects = state.projects.map((p) => (p.id === project.id ? { ...p, ...summarizeClient(project) } : p)).sort(sortProjects);
    setSaveState(`已保存 ${new Date().toLocaleTimeString("zh-CN", { hour12: false })}`, "ok");
    renderProjectSelect();
    renderNav();
    if (state.view === "stage") renderStage();
    else renderDouyin();
  } catch (err) {
    setSaveState("保存失败", "err");
    toast(`保存失败：${err.message}`, true);
  } finally {
    state.busy = false;
  }
}

function summarizeClient(p) {
  return {
    id: p.id,
    name: p.name,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
    stage: p.stage,
    aspectRatio: p.settings?.aspectRatio ?? "9:16",
    assetCount: Array.isArray(p.assets) ? p.assets.length : 0,
    shotCount: Array.isArray(p.storyboard?.shots) ? p.storyboard.shots.length : 0,
    hasFinal: Boolean(p.delivery?.finalVideo),
  };
}

function sortProjects(a, b) {
  return String(b.updatedAt).localeCompare(String(a.updatedAt));
}

function showWorkspace() {
  $("#emptyState").classList.add("hidden");
  $("#workspace").classList.remove("hidden");
}

function showEmpty() {
  $("#emptyState").classList.remove("hidden");
  $("#workspace").classList.add("hidden");
}

async function refreshProjects() {
  const { projects } = await api("/api/projects");
  state.projects = projects;
  renderProjectSelect();
}

async function openProject(id) {
  setSaveState("加载中…");
  try {
    const { project } = await api(`/api/projects/${encodeURIComponent(id)}`);
    stopPromoTimers();
    if (promoState.recorder) {
      try {
        promoState.recorder.onstop = null;
        promoState.recorder.stop();
      } catch {}
    }
    promoState.recorder = null;
    promoState.recording = false;
    promoState.recBlob = null;
    promoState.recError = "";
    promoState.savingVoice = false;
    promoState.data = null;
    promoState.loadedPid = null;
    promoState.error = "";
    promoState.voiceLineId = null;
    promoState.busy = "";
    state.project = project;
    state.view = "stage";
    resetMaterialsFilters();
    storyboardState.selectedShotId = null;
    storyboardState.generating = false;
    storyboardState.applying = false;
    motionState.selectedId = project.motion?.selectedId || null;
    motionState.genError = "";
    if (!motionState.generating) motionState.loadFailed = false;
    stopProductionPolling();
    productionState.initFor = null;
    productionState.starting = false;
    productionState.startError = "";
    audioState.data = null;
    audioState.loading = false;
    audioState.loadFailed = false;
    audioState.error = "";
    audioState.uploading = false;
    audioState.uploadError = "";
    audioState.mixing = false;
    audioState.mixError = "";
    deliveryState.info = null;
    deliveryState.loading = false;
    deliveryState.loadFailed = false;
    deliveryState.loadedPid = null;
    deliveryState.loadedAt = null;
    deliveryState.error = "";
    deliveryState.busyAction = "";
    deliveryState.actionError = "";
    deliveryState.lastActionNote = "";
    if (!analysisState.running) {
      analysisState.currentId = null;
      analysisState.currentName = "";
    }
    localStorage.setItem("workbench:lastProject", id);
    showWorkspace();
    renderProjectSelect();
    renderNav();
    renderStage();
    setSaveState("已同步", "ok");
  } catch (err) {
    toast(`打开项目失败：${err.message}`, true);
    setSaveState("");
  }
}

async function switchStage(stageId) {
  if (!state.project) return;
  if (state.view === "stage" && state.project.stage === stageId) return;
  if (stageId !== "promo") {
    stopPromoPolling();
    if (promoState.recording) stopVoiceRecording();
  }
  state.view = "stage";
  state.project.stage = stageId;
  renderNav();
  renderStage();
  await patchProject({ stage: stageId });
}

function openModal() {
  const modal = $("#modalBackdrop");
  modal.classList.remove("hidden");
  const input = $("#newProjectName");
  input.value = "";
  $("#newProjectError").classList.add("hidden");
  state.newAspect = "9:16";
  $("#newAspectGroup").querySelectorAll(".seg").forEach((b) => {
    b.classList.toggle("active", b.dataset.aspect === "9:16");
  });
  setTimeout(() => input.focus(), 30);
}

function closeModal() {
  $("#modalBackdrop").classList.add("hidden");
}

async function createProject(e) {
  e.preventDefault();
  const name = $("#newProjectName").value.trim();
  const errEl = $("#newProjectError");
  if (!name) {
    errEl.textContent = "请填写项目名称";
    errEl.classList.remove("hidden");
    return;
  }
  errEl.classList.add("hidden");
  const btn = $("#modalCreate");
  btn.disabled = true;
  btn.textContent = "创建中…";
  try {
    const { project } = await api("/api/projects", {
      method: "POST",
      body: {
        name,
        settings: { aspectRatio: state.newAspect, fps: Number($("#newProjectFps").value) || 30 },
      },
    });
    closeModal();
    await refreshProjects();
    await openProject(project.id);
    toast(`已创建项目「${project.name}」`);
  } catch (err) {
    errEl.textContent = err.message;
    errEl.classList.remove("hidden");
  } finally {
    btn.disabled = false;
    btn.textContent = "创建项目";
  }
}

function bindGlobalEvents() {
  $("#stageNav").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-stage]");
    if (!btn) return;
    switchStage(btn.dataset.stage);
  });

  const helpBackdrop = $("#helpBackdrop");
  const closeHelp = () => helpBackdrop?.classList.add("hidden");
  $("#helpBtn")?.addEventListener("click", () => helpBackdrop?.classList.remove("hidden"));
  $("#helpCloseBtn")?.addEventListener("click", closeHelp);
  helpBackdrop?.addEventListener("click", (e) => {
    if (e.target === helpBackdrop) closeHelp();
  });

  $("#themeToggleBtn")?.addEventListener("click", () => {
    const cur = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
    applyTheme(cur === "dark" ? "light" : "dark");
  });

  $("#sidebarToggle")?.addEventListener("click", () => {
    applySidebarCollapsed(!state.sidebarCollapsed);
  });
  $("#runtimePill")?.addEventListener("click", () => refreshRuntimeStatus());

  $("#douyinNavBtn").addEventListener("click", () => {
    if (!state.project) return;
    state.view = "douyin";
    renderNav();
    renderDouyin();
  });

  $("#projectSelect").addEventListener("change", (e) => {
    if (e.target.value) openProject(e.target.value);
  });

  $("#newProjectBtn").addEventListener("click", openModal);
  $("#emptyNewBtn").addEventListener("click", openModal);
  $("#modalCancel").addEventListener("click", closeModal);
  $("#modalBackdrop").addEventListener("click", (e) => {
    if (e.target === $("#modalBackdrop")) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!$("#modalBackdrop").classList.contains("hidden")) closeModal();
      if (!$("#helpBackdrop").classList.contains("hidden")) $("#helpBackdrop").classList.add("hidden");
    }
  });
  $("#newAspectGroup").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-aspect]");
    if (!btn) return;
    state.newAspect = btn.dataset.aspect;
    $("#newAspectGroup").querySelectorAll(".seg").forEach((b) => {
      b.classList.toggle("active", b === btn);
    });
  });
  $("#newProjectForm").addEventListener("submit", createProject);

  const hasDraggedFiles = (e) => Array.from(e.dataTransfer?.types || []).includes("Files");
  window.addEventListener("dragover", (e) => {
    if (hasDraggedFiles(e)) e.preventDefault();
  });
  window.addEventListener("drop", (e) => {
    if (hasDraggedFiles(e)) e.preventDefault();
  });
}

async function init() {
  applyTheme(localStorage.getItem("workbench:theme") || "light");
  applySidebarCollapsed(localStorage.getItem("workbench:sidebarCollapsed") === "1");
  bindGlobalEvents();
  renderNav();
  refreshRuntimeStatus();
  setInterval(refreshRuntimeStatus, 20000);
  try {
    const [meta, integrations, { projects }] = await Promise.all([
      api("/api/meta"),
      api("/api/integrations/status"),
      api("/api/projects"),
    ]);
    state.meta = meta;
    state.integrations = integrations;
    state.projects = projects;
    renderNav();
    renderProjectSelect();
    if (!projects.length) {
      showEmpty();
      return;
    }
    const last = localStorage.getItem("workbench:lastProject");
    const target = projects.find((p) => p.id === last) || projects[0];
    await openProject(target.id);
  } catch (err) {
    toast(`初始化失败：${err.message}`, true);
    setSaveState("连接失败", "err");
  }
}

init();
