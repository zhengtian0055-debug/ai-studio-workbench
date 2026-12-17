import http from "node:http";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { DatabaseSync } from "node:sqlite";
import { checkGeneratedCode, sanitizeGeneratedCode } from "./tools/motion_code_guard.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, "public");
const PROJECTS_DIR = path.join(__dirname, "projects");
const MOTION_DIR = path.join(__dirname, "motion");
const MOTION_PUBLIC_DIR = path.join(MOTION_DIR, "public");
const MOTION_GENERATED_DIR = path.join(MOTION_DIR, "src", "workbench", "generated");
const MOTION_MANIFEST = path.join(__dirname, "motion-generated.json");
const MOTION_BUILD_SCRIPT = path.join(__dirname, "tools", "build_motion_preview.mjs");
const MOTION_CATALOG = path.join(PUBLIC_DIR, "motion-preview", "compositions.json");
const MOTION_BUNDLE = path.join(PUBLIC_DIR, "motion-preview", "bundle.js");
const MOTION_PUBLIC_PREFIXES = ["/img/", "/audio/", "/video/"];
const REMOTION_CLI = path.join(MOTION_DIR, "node_modules", "@remotion", "cli", "remotion-cli.js");
const WORKBENCH_RENDER_ENTRY = "src/workbench/render-root.tsx";
const AUDIO_EXTS = new Set([".wav", ".mp3", ".m4a", ".aac", ".ogg", ".flac"]);
const PRODUCTION_FILE_EXTS = new Set([
  ".mp4",
  ".wav",
  ".mp3",
  ".m4a",
  ".aac",
  ".ogg",
  ".flac",
  ".srt",
  ".ass",
  ".png",
  ".jpg",
  ".jpeg",
  ".json",
  ".txt",
  ".md",
]);
const activeProdJobs = new Set();
const DOUYIN_DATA_DIR = path.join(
  process.env.LOCALAPPDATA ||
    (process.env.USERPROFILE ? path.join(process.env.USERPROFILE, "AppData", "Local") : ""),
  "Packages",
  "OpenAI.Codex_2p2nqsd0c76g0",
  "LocalCache",
  "Local",
  "douyin-creator-mcp",
  "douyin-mcp-main",
  "data",
);
const DOUYIN_DB = path.join(DOUYIN_DATA_DIR, "douyin.sqlite");
const IMAGE_SCRIPT = path.join(__dirname, "tools", "process_image.py");
const PORT = Number(process.env.PORT || 5177);
const HOST = "127.0.0.1";
const VERSION = "0.8.0";

const STAGES = [
  "materials",
  "analysis",
  "storyboard",
  "motion",
  "production",
  "audio",
  "delivery",
  "promo",
];
const ASPECT_RATIOS = ["9:16", "16:9", "1:1"];
const FPS_VALUES = [24, 25, 30, 50, 60];
const MAX_BODY_BYTES = 1024 * 1024;
const ID_RE = /^[a-zA-Z0-9_-]{4,64}$/;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
};

function loadEnvFile() {
  const file = path.join(__dirname, ".env");
  if (!fs.existsSync(file)) return {};
  const out = {};
  for (const rawLine of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq < 1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    out[key] = value;
  }
  return out;
}

const ENV = { ...loadEnvFile(), ...process.env };

const MAX_UPLOAD_MB = Number(ENV.MAX_UPLOAD_MB || 2048);
const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024;
const IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif", ".bmp", ".tif", ".tiff", ".heic", ".heif"]);
const VIDEO_EXTS = new Set([".mp4", ".mov", ".m4v", ".webm", ".mkv", ".avi", ".mts", ".m2ts", ".flv"]);
const BROWSER_IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);
const ASSET_MIME = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".bmp": "image/bmp",
  ".tif": "image/tiff",
  ".tiff": "image/tiff",
  ".heic": "image/heic",
  ".heif": "image/heif",
  ".mp4": "video/mp4",
  ".m4v": "video/mp4",
  ".mov": "video/quicktime",
  ".webm": "video/webm",
  ".mkv": "video/x-matroska",
  ".avi": "video/x-msvideo",
  ".mts": "video/mp2t",
  ".m2ts": "video/mp2t",
  ".flv": "video/x-flv",
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".aac": "audio/aac",
  ".ogg": "audio/ogg",
  ".flac": "audio/flac",
};
const ASSET_ID_RE = /^a_[a-f0-9]{16}$/;

function log(...args) {
  const ts = new Date().toISOString().slice(11, 19);
  console.log(`[workbench ${ts}]`, ...args);
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store",
  });
  res.end(body);
}

function sendError(res, status, message) {
  sendJson(res, status, { error: message });
}

async function readJsonBody(req) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > MAX_BODY_BYTES) {
      const err = new Error("请求体过大");
      err.statusCode = 413;
      throw err;
    }
    chunks.push(chunk);
  }
  if (total === 0) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    const err = new Error("请求体不是有效的 JSON");
    err.statusCode = 400;
    throw err;
  }
}

function projectDir(id) {
  if (!ID_RE.test(id)) return null;
  return path.join(PROJECTS_DIR, id);
}

function projectFile(id) {
  const dir = projectDir(id);
  return dir ? path.join(dir, "project.json") : null;
}

function newProjectId() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  return `p_${stamp}_${crypto.randomBytes(2).toString("hex")}`;
}

function createEmptyProject(id, name) {
  const now = new Date().toISOString();
  return {
    schemaVersion: 1,
    id,
    name,
    createdAt: now,
    updatedAt: now,
    stage: "materials",
    settings: { aspectRatio: "9:16", fps: 30, resolution: "1080x1920" },
    notes: "",
    assets: [],
    analysis: { status: "not_started", model: null, items: {} },
    storyboard: { status: "empty", shots: [] },
    motion: { compositions: [], generated: [] },
    production: { jobs: [], outputs: [] },
    audio: { bgmEnabled: false, tracks: [] },
    delivery: { finalVideo: null, renders: [] },
  };
}

const writeQueues = new Map();

function enqueueWrite(id, task) {
  const prev = writeQueues.get(id) || Promise.resolve();
  const next = prev.then(task, task);
  writeQueues.set(id, next.catch(() => {}));
  return next;
}

async function readProject(id) {
  const file = projectFile(id);
  if (!file) return null;
  try {
    return JSON.parse(await fsp.readFile(file, "utf8"));
  } catch (err) {
    if (err.code === "ENOENT") return null;
    throw err;
  }
}

async function writeProjectAtomic(project) {
  const dir = projectDir(project.id);
  const file = path.join(dir, "project.json");
  const tmp = path.join(dir, `.project.${crypto.randomBytes(4).toString("hex")}.tmp`);
  await fsp.writeFile(tmp, JSON.stringify(project, null, 2) + "\n", "utf8");
  for (let attempt = 0; ; attempt++) {
    try {
      await fsp.rename(tmp, file);
      return;
    } catch (err) {
      if (attempt < 6 && ["EPERM", "EACCES", "EBUSY"].includes(err.code)) {
        await new Promise((r) => setTimeout(r, 40 * (attempt + 1)));
        continue;
      }
      await fsp.unlink(tmp).catch(() => {});
      throw err;
    }
  }
}

function summarize(project) {
  return {
    id: project.id,
    name: project.name,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
    stage: project.stage,
    aspectRatio: project.settings?.aspectRatio ?? "9:16",
    assetCount: Array.isArray(project.assets) ? project.assets.length : 0,
    shotCount: Array.isArray(project.storyboard?.shots)
      ? project.storyboard.shots.length
      : 0,
    hasFinal: Boolean(project.delivery?.finalVideo),
  };
}

async function listProjects() {
  await fsp.mkdir(PROJECTS_DIR, { recursive: true });
  const entries = await fsp.readdir(PROJECTS_DIR, { withFileTypes: true });
  const items = [];
  for (const entry of entries) {
    if (!entry.isDirectory() || !ID_RE.test(entry.name)) continue;
    try {
      const p = await readProject(entry.name);
      if (p) items.push(summarize(p));
    } catch (err) {
      log("读取项目失败", entry.name, err.message);
    }
  }
  items.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  return items;
}

function validatePatch(patch) {
  if (!patch || typeof patch !== "object" || Array.isArray(patch)) {
    return "patch 必须是对象";
  }
  const allowed = new Set([
    "name",
    "stage",
    "settings",
    "notes",
    "assets",
    "analysis",
    "storyboard",
    "motion",
    "production",
    "audio",
    "delivery",
  ]);
  for (const key of Object.keys(patch)) {
    if (!allowed.has(key)) return `不允许修改字段：${key}`;
  }
  if ("name" in patch) {
    if (typeof patch.name !== "string") return "项目名称必须是字符串";
    const n = patch.name.trim();
    if (n.length < 1 || n.length > 80) return "项目名称长度需在 1-80 字之间";
    patch.name = n;
  }
  if ("stage" in patch && !STAGES.includes(patch.stage)) {
    return "未知阶段";
  }
  if ("settings" in patch) {
    if (!patch.settings || typeof patch.settings !== "object") {
      return "settings 必须是对象";
    }
    const s = patch.settings;
    for (const key of Object.keys(s)) {
      if (!["aspectRatio", "fps", "resolution"].includes(key)) {
        return `settings 不支持字段：${key}`;
      }
    }
    if ("aspectRatio" in s && !ASPECT_RATIOS.includes(s.aspectRatio)) {
      return "画面比例仅支持 9:16 / 16:9 / 1:1";
    }
    if ("fps" in s && !FPS_VALUES.includes(s.fps)) {
      return "帧率不受支持";
    }
  }
  if ("notes" in patch && typeof patch.notes !== "string") {
    return "notes 必须是字符串";
  }
  if ("audio" in patch) {
    const a = patch.audio;
    if (!a || typeof a !== "object" || Array.isArray(a)) {
      return "audio 必须是对象";
    }
    if ("bgmEnabled" in a && typeof a.bgmEnabled !== "boolean") {
      return "audio.bgmEnabled 必须是布尔值";
    }
  }
  if ("analysis" in patch && (!patch.analysis || typeof patch.analysis !== "object")) {
    return "analysis 必须是对象";
  }
  if ("storyboard" in patch && (!patch.storyboard || typeof patch.storyboard !== "object")) {
    return "storyboard 必须是对象";
  }
  if ("motion" in patch) {
    const m = patch.motion;
    if (!m || typeof m !== "object" || Array.isArray(m)) return "motion 必须是对象";
    if ("selectedId" in m && m.selectedId !== null && typeof m.selectedId !== "string") {
      return "motion.selectedId 必须是字符串或 null";
    }
    if ("generatedIds" in m && !Array.isArray(m.generatedIds)) {
      return "motion.generatedIds 必须是数组";
    }
  }
  if ("production" in patch && (!patch.production || typeof patch.production !== "object")) {
    return "production 必须是对象";
  }
  if ("delivery" in patch && (!patch.delivery || typeof patch.delivery !== "object")) {
    return "delivery 必须是对象";
  }
  if ("assets" in patch && !Array.isArray(patch.assets)) {
    return "assets 必须是数组";
  }
  return null;
}

async function updateProject(id, patch) {
  return enqueueWrite(id, async () => {
    const current = await readProject(id);
    if (!current) return null;
    for (const [key, value] of Object.entries(patch)) {
      if (key === "settings") {
        current.settings = { ...current.settings, ...value };
        if (value.aspectRatio && !("resolution" in value)) {
          current.settings.resolution =
            value.aspectRatio === "16:9"
              ? "1920x1080"
              : value.aspectRatio === "1:1"
                ? "1080x1080"
                : "1080x1920";
        }
      } else if (key === "audio") {
        current.audio = { ...current.audio, ...value };
      } else {
        current[key] = value;
      }
    }
    current.updatedAt = new Date().toISOString();
    await writeProjectAtomic(current);
    return current;
  });
}

/* ---------------- 素材处理：FFprobe / FFmpeg / Pillow ---------------- */

function httpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function round3(n) {
  return Math.round(n * 1000) / 1000;
}

function toPositiveNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function parseFrameRate(value) {
  if (!value || typeof value !== "string") return null;
  const parts = value.split("/");
  const num = Number(parts[0]);
  const den = parts.length > 1 ? Number(parts[1]) : 1;
  if (!Number.isFinite(num) || !Number.isFinite(den) || num <= 0 || den <= 0) return null;
  const fps = num / den;
  if (!Number.isFinite(fps) || fps <= 0) return null;
  return round3(fps);
}

function runProcess(cmd, args, { timeoutMs = 60000, cwd } = {}) {
  return new Promise((resolve) => {
    let child;
    try {
      child = spawn(cmd, args, { cwd, windowsHide: true });
    } catch (err) {
      resolve({ code: -1, stdout: "", stderr: "", timedOut: false, spawnError: err.message });
      return;
    }
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    let settled = false;
    let spawnError = null;
    let timer = null;
    const finish = (code, signal) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      resolve({ code: code ?? -1, signal: signal ?? null, stdout, stderr, timedOut, spawnError });
    };
    child.stdout.on("data", (d) => {
      stdout += d.toString("utf8");
      if (stdout.length > 8 * 1024 * 1024) stdout = stdout.slice(0, 8 * 1024 * 1024);
    });
    child.stderr.on("data", (d) => {
      stderr += d.toString("utf8");
      if (stderr.length > 512 * 1024) stderr = stderr.slice(0, 512 * 1024);
    });
    timer = setTimeout(() => {
      timedOut = true;
      child.kill();
    }, timeoutMs);
    child.on("error", (err) => {
      spawnError = err.message;
      finish(-1);
    });
    child.on("close", (code, signal) => finish(code, signal));
  });
}

function firstLine(text) {
  return String(text || "").trim().split(/\r?\n/).find((l) => l.trim()) || "";
}

let imagePythonCache;

async function resolveImagePython() {
  if (imagePythonCache !== undefined) return imagePythonCache;
  const candidates = [
    ENV.IMAGE_PYTHON,
    path.resolve(__dirname, "..", ".venv", "Scripts", "python.exe"),
    "python",
  ].filter(Boolean);
  for (const cand of candidates) {
    const r = await runProcess(cand, ["-c", "import PIL, pillow_heif; print('OK')"], { timeoutMs: 10000 });
    if (r.code === 0 && r.stdout.includes("OK")) {
      imagePythonCache = cand;
      log("图像处理 Python：", cand);
      return cand;
    }
  }
  imagePythonCache = null;
  log("警告：未找到同时支持 Pillow 与 pillow_heif 的 Python 环境");
  return null;
}

async function processImage(tmpPath, thumbAbs, previewAbs, ext) {
  const py = await resolveImagePython();
  if (!py) throw httpError(500, "未找到可用的图像处理环境（需要 Pillow + pillow_heif）");
  const needPreview = !BROWSER_IMAGE_EXTS.has(ext);
  const suffix = crypto.randomBytes(3).toString("hex");
  const tmpThumb = path.join(path.dirname(thumbAbs), `.thumb_${suffix}.tmp.jpg`);
  const tmpPreview = path.join(path.dirname(previewAbs), `.preview_${suffix}.tmp.jpg`);
  const r = await runProcess(py, [IMAGE_SCRIPT, tmpPath, tmpThumb, needPreview ? tmpPreview : "-"], {
    timeoutMs: 60000,
  });
  let out = null;
  const lastLine = (r.stdout || "").trim().split(/\r?\n/).filter(Boolean).pop();
  if (lastLine) {
    try {
      out = JSON.parse(lastLine);
    } catch {}
  }
  if (r.spawnError || r.timedOut || !out || !out.ok) {
    await fsp.rm(tmpThumb, { force: true }).catch(() => {});
    await fsp.rm(tmpPreview, { force: true }).catch(() => {});
    if (r.spawnError) throw httpError(500, `图像处理程序启动失败：${r.spawnError}`);
    if (r.timedOut) throw httpError(422, "图片处理超时：文件可能损坏或过大");
    const reason = out?.error || firstLine(r.stderr) || "未知错误";
    throw httpError(422, `图片解析失败：文件可能已损坏或格式不受支持（${reason}）`);
  }
  await fsp.rename(tmpThumb, thumbAbs);
  if (needPreview) {
    await fsp.rename(tmpPreview, previewAbs);
  } else {
    await fsp.rm(previewAbs, { force: true }).catch(() => {});
  }
  return {
    width: out.width,
    height: out.height,
    duration: null,
    fps: null,
    format: {
      container: (out.format || ext.replace(".", "")).toUpperCase(),
      longName: `图片 (${out.format || ext.replace(".", "").toUpperCase()})`,
      bitRate: null,
      formatName: null,
    },
    video: null,
    audio: null,
    hasPreview: needPreview,
    thumbWidth: out.thumbWidth ?? null,
    thumbHeight: out.thumbHeight ?? null,
  };
}

async function makeVideoThumb(srcPath, thumbAbs, duration) {
  const suffix = crypto.randomBytes(3).toString("hex");
  const tmpOut = path.join(path.dirname(thumbAbs), `.vthumb_${suffix}.tmp.jpg`);
  const seeks = [Math.min(1, Math.max(0, duration * 0.25)), 0];
  for (const seek of seeks) {
    const args = ["-v", "error", "-y"];
    if (seek > 0) args.push("-ss", String(seek));
    args.push("-i", srcPath, "-frames:v", "1", "-vf", "scale='if(gt(iw,480),480,iw)':-2", "-q:v", "3", tmpOut);
    const r = await runProcess("ffmpeg", args, { timeoutMs: 45000 });
    if (r.code === 0 && fs.existsSync(tmpOut)) {
      const st = await fsp.stat(tmpOut);
      if (st.size > 0) {
        await fsp.rename(tmpOut, thumbAbs);
        return true;
      }
    }
    await fsp.rm(tmpOut, { force: true }).catch(() => {});
  }
  return false;
}

async function processVideo(tmpPath, thumbAbs, ext) {
  const probe = await runProcess(
    "ffprobe",
    ["-v", "error", "-print_format", "json", "-show_format", "-show_streams", tmpPath],
    { timeoutMs: 30000 },
  );
  if (probe.spawnError) throw httpError(500, `ffprobe 启动失败：${probe.spawnError}`);
  if (probe.timedOut) throw httpError(422, "视频解析超时：文件可能已损坏或过大");
  if (probe.code !== 0) {
    let detail = firstLine(probe.stderr).replace(/^\[[^\]]*@[^\]]*\]\s*/, "");
    detail = detail.split(tmpPath).join("").replace(/^[:\s-]+/, "");
    throw httpError(422, `视频解析失败：文件可能已损坏或不是有效的视频${detail ? `（${detail}）` : ""}`);
  }
  let data;
  try {
    data = JSON.parse(probe.stdout);
  } catch {
    throw httpError(422, "视频解析失败：ffprobe 未返回有效结果");
  }
  const streams = Array.isArray(data.streams) ? data.streams : [];
  const vs =
    streams.find((s) => s.codec_type === "video" && s.disposition?.attached_pic !== 1) ||
    streams.find((s) => s.codec_type === "video");
  if (!vs) throw httpError(422, "视频解析失败：文件中没有找到视频轨道");
  const as = streams.find((s) => s.codec_type === "audio") || null;
  const fmt = data.format || {};
  const duration = toPositiveNumber(fmt.duration) ?? toPositiveNumber(vs.duration);
  if (!duration) throw httpError(422, "视频解析失败：无法读取有效时长");
  const width = Number(vs.width) || 0;
  const height = Number(vs.height) || 0;
  if (!width || !height) throw httpError(422, "视频解析失败：无法读取分辨率");
  let rotation = null;
  const sideRotation = (vs.side_data_list || []).find((x) => x.rotation !== undefined);
  if (sideRotation) rotation = Number(sideRotation.rotation) || 0;
  else if (vs.tags?.rotate) rotation = Number(vs.tags.rotate) || 0;
  const fps = parseFrameRate(vs.avg_frame_rate) || parseFrameRate(vs.r_frame_rate) || null;

  if (!fs.existsSync(thumbAbs)) {
    const ok = await makeVideoThumb(tmpPath, thumbAbs, duration);
    if (!ok) throw httpError(422, "视频缩略图生成失败：视频可能已损坏或编码不受支持");
  }

  const audio = as
    ? {
        codec: as.codec_name || "",
        codecLong: as.codec_long_name || "",
        sampleRate: Number(as.sample_rate) || null,
        channels: Number(as.channels) || null,
        channelLayout: as.channel_layout || "",
        bitRate: Number(as.bit_rate) || null,
        duration: toPositiveNumber(as.duration),
      }
    : null;

  return {
    width,
    height,
    duration: round3(duration),
    fps,
    format: {
      container: ext.replace(".", "").toUpperCase(),
      longName: fmt.format_long_name || fmt.format_name || "",
      bitRate: Number(fmt.bit_rate) || null,
      formatName: fmt.format_name || "",
    },
    video: {
      codec: vs.codec_name || "",
      codecLong: vs.codec_long_name || "",
      profile: vs.profile || "",
      pixFmt: vs.pix_fmt || "",
      bitRate: Number(vs.bit_rate) || null,
      nbFrames: Number(vs.nb_frames) || null,
      rotation,
    },
    audio,
    hasPreview: false,
    thumbWidth: null,
    thumbHeight: null,
  };
}

function safeProjectPath(projectId, relPath) {
  const root = projectDir(projectId);
  if (!root) throw httpError(400, "项目 ID 无效");
  const target = path.resolve(root, relPath);
  if (!target.startsWith(root + path.sep)) throw httpError(400, "非法文件路径");
  return target;
}

async function serveProjectFile(req, res, absPath, mime, cacheControl = "private, max-age=3600") {
  let st;
  try {
    st = await fsp.stat(absPath);
    if (!st.isFile()) throw new Error("not file");
  } catch {
    return sendError(res, 404, "文件不存在");
  }
  res.setHeader("Accept-Ranges", "bytes");
  res.setHeader("Content-Type", mime || "application/octet-stream");
  res.setHeader("Cache-Control", cacheControl);
  const range = req.headers.range;
  if (range) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(String(range).trim());
    if (m && (m[1] || m[2])) {
      let start;
      let end;
      if (m[1] === "") {
        const suffix = Number(m[2]);
        start = Math.max(0, st.size - suffix);
        end = st.size - 1;
      } else {
        start = Number(m[1]);
        end = m[2] ? Math.min(Number(m[2]), st.size - 1) : st.size - 1;
      }
      if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= st.size) {
        res.writeHead(416, { "Content-Range": `bytes */${st.size}` });
        res.end();
        return;
      }
      res.writeHead(206, {
        "Content-Range": `bytes ${start}-${end}/${st.size}`,
        "Content-Length": end - start + 1,
      });
      if (req.method === "HEAD") return res.end();
      fs.createReadStream(absPath, { start, end }).pipe(res);
      return;
    }
  }
  res.writeHead(200, { "Content-Length": st.size });
  if (req.method === "HEAD") return res.end();
  fs.createReadStream(absPath).pipe(res);
}

function sanitizeFilename(rawName) {
  let name = String(rawName || "").normalize("NFC");
  name = name.split(/[\\/]/).pop() || "";
  name = name.replace(/[\u0000-\u001f\u007f]/g, "").trim();
  if (!name) return "";
  if (name.length > 180) {
    const ext = path.extname(name);
    name = name.slice(0, 180 - ext.length) + ext;
  }
  return name;
}

async function importAssetFromFile(projectId, { tmpPath, filename, size, hash }) {
  const ext = path.extname(filename).toLowerCase();
  const kind = IMAGE_EXTS.has(ext) ? "image" : "video";
  const assetId = `a_${hash.slice(0, 16)}`;
  const pdir = projectDir(projectId);
  const sourcesDir = path.join(pdir, "sources");
  const thumbsDir = path.join(pdir, "thumbs");
  const previewsDir = path.join(pdir, "previews");
  await Promise.all([
    fsp.mkdir(sourcesDir, { recursive: true }),
    fsp.mkdir(thumbsDir, { recursive: true }),
    fsp.mkdir(previewsDir, { recursive: true }),
  ]);

  const current = await readProject(projectId);
  if (!current) throw httpError(404, "项目不存在");
  const existing = (current.assets || []).find((a) => a.hash === hash);
  if (existing) {
    await fsp.rm(tmpPath, { force: true }).catch(() => {});
    return { asset: existing, duplicate: true };
  }

  const storedRel = `sources/${assetId}${ext}`;
  const storedAbs = path.join(sourcesDir, `${assetId}${ext}`);
  const thumbRel = `thumbs/${assetId}.jpg`;
  const thumbAbs = path.join(thumbsDir, `${assetId}.jpg`);
  const previewRel = `previews/${assetId}.jpg`;
  const previewAbs = path.join(previewsDir, `${assetId}.jpg`);

  let info;
  try {
    info = kind === "image" ? await processImage(tmpPath, thumbAbs, previewAbs, ext) : await processVideo(tmpPath, thumbAbs, ext);
  } catch (err) {
    await fsp.rm(tmpPath, { force: true }).catch(() => {});
    throw err;
  }

  if (fs.existsSync(storedAbs)) {
    await fsp.rm(tmpPath, { force: true }).catch(() => {});
  } else {
    try {
      await fsp.rename(tmpPath, storedAbs);
    } catch {
      await fsp.copyFile(tmpPath, storedAbs);
      await fsp.rm(tmpPath, { force: true }).catch(() => {});
    }
  }

  const asset = {
    id: assetId,
    hash,
    filename,
    kind,
    ext,
    mime: ASSET_MIME[ext] || "application/octet-stream",
    size,
    importedAt: new Date().toISOString(),
    source: storedRel,
    thumb: thumbRel,
    preview: info.hasPreview ? previewRel : null,
    favorite: false,
    status: "normal",
    width: info.width,
    height: info.height,
    duration: info.duration,
    fps: info.fps,
    format: info.format,
    video: info.video,
    audio: info.audio,
  };

  const stemOf = (name) => String(name || "").replace(/\.[^.]+$/, "").trim().toLowerCase();
  const linkLivePhoto = (list, item) => {
    if (item.kind === "image" && ![".heic", ".heif"].includes(item.ext)) return;
    if (item.kind === "video" && ![".mov", ".mp4"].includes(item.ext)) return;
    const stem = stemOf(item.filename);
    if (!stem) return;
    const mate = list.find(
      (o) =>
        o.id !== item.id &&
        o.kind !== item.kind &&
        (o.kind === "image" ? [".heic", ".heif"].includes(o.ext) : [".mov", ".mp4"].includes(o.ext)) &&
        stemOf(o.filename) === stem,
    );
    if (!mate) return;
    if (item.kind === "image") {
      item.liveVideoId = mate.id;
      mate.liveImageId = item.id;
    } else {
      item.liveImageId = mate.id;
      mate.liveVideoId = item.id;
    }
  };

  let result = null;
  await enqueueWrite(projectId, async () => {
    const cur = await readProject(projectId);
    if (!cur) throw httpError(404, "项目不存在");
    cur.assets = cur.assets || [];
    const dup = cur.assets.find((a) => a.hash === hash);
    if (dup) {
      linkLivePhoto(cur.assets, dup);
      cur.updatedAt = new Date().toISOString();
      await writeProjectAtomic(cur);
      result = { asset: dup, duplicate: true };
      return;
    }
    cur.assets.push(asset);
    linkLivePhoto(cur.assets, asset);
    cur.updatedAt = new Date().toISOString();
    await writeProjectAtomic(cur);
    result = { asset, duplicate: false };
  });
  return result;
}

async function handleUpload(req, res, projectId, rawFilename) {
  const filename = sanitizeFilename(rawFilename);
  if (!filename) return sendError(res, 400, "缺少有效的文件名");
  const ext = path.extname(filename).toLowerCase();
  if (!IMAGE_EXTS.has(ext) && !VIDEO_EXTS.has(ext)) {
    return sendError(res, 415, `暂不支持的文件类型：${ext || "无扩展名"}（第三阶段支持图片与视频）`);
  }
  const contentLength = Number(req.headers["content-length"] || 0);
  if (contentLength > MAX_UPLOAD_BYTES) {
    req.resume();
    return sendError(res, 413, `文件超过上限 ${MAX_UPLOAD_MB} MB`);
  }
  const inboxDir = path.join(projectDir(projectId), ".inbox");
  await fsp.mkdir(inboxDir, { recursive: true });
  const tmpPath = path.join(inboxDir, `up_${Date.now()}_${crypto.randomBytes(4).toString("hex")}.part`);
  const hash = crypto.createHash("sha256");
  let size = 0;
  const ws = fs.createWriteStream(tmpPath);
  let wsError = null;
  ws.on("error", (err) => {
    wsError = err;
  });
  try {
    for await (const chunk of req) {
      size += chunk.length;
      if (size > MAX_UPLOAD_BYTES) throw httpError(413, `文件超过上限 ${MAX_UPLOAD_MB} MB`);
      hash.update(chunk);
      if (!ws.write(chunk)) await once(ws, "drain");
      if (wsError) throw wsError;
    }
    await new Promise((resolve, reject) => ws.end((err) => (err ? reject(err) : resolve())));
  } catch (err) {
    ws.destroy();
    await fsp.rm(tmpPath, { force: true }).catch(() => {});
    throw err;
  }
  if (size === 0) {
    await fsp.rm(tmpPath, { force: true }).catch(() => {});
    return sendError(res, 400, "文件为空（0 字节）");
  }
  const digest = hash.digest("hex");
  let result;
  try {
    result = await importAssetFromFile(projectId, { tmpPath, filename, size, hash: digest });
  } catch (err) {
    await fsp.rm(tmpPath, { force: true }).catch(() => {});
    throw err;
  }
  log(result.duplicate ? "重复素材已跳过" : "导入素材", filename, `${size}B`, result.asset.id);
  sendJson(res, result.duplicate ? 200 : 201, result);
}

/* ---------------- 第四阶段：视觉素材分析与分镜规划 ---------------- */

function getVisionConfig() {
  const base = String(ENV.VISION_API_BASE || "").replace(/\/+$/, "");
  const key = ENV.VISION_API_KEY || "";
  const model = ENV.VISION_MODEL || "";
  if (!base || !key || !model) {
    throw httpError(503, "视觉模型未配置：请在 workbench/.env 中设置 VISION_API_BASE、VISION_API_KEY、VISION_MODEL");
  }
  return { base, key, model };
}

function extractJsonObject(text) {
  const raw = String(text || "").trim();
  const candidates = [raw];
  const fence = /```(?:json)?\s*([\s\S]*?)```/i.exec(raw);
  if (fence) candidates.push(fence[1].trim());
  const first = raw.indexOf("{");
  const last = raw.lastIndexOf("}");
  if (first >= 0 && last > first) candidates.push(raw.slice(first, last + 1));
  for (const c of candidates) {
    try {
      const v = JSON.parse(c);
      if (v && typeof v === "object") return v;
    } catch {}
  }
  throw httpError(502, `模型返回内容不是有效的 JSON（片段：${raw.slice(0, 120).replace(/\s+/g, " ")}）`);
}

async function callModelRaw({ system, user, images = [], maxTokens = 1800, timeoutMs = 120000, temperature = 0.2 }) {
  const cfg = getVisionConfig();
  const userContent = images.length
    ? [{ type: "text", text: user }, ...images.map((url) => ({ type: "image_url", image_url: { url } }))]
    : user;
  const payload = {
    model: cfg.model,
    messages: [
      { role: "system", content: system },
      { role: "user", content: userContent },
    ],
    temperature,
    max_tokens: maxTokens,
    enable_thinking: false,
  };
  let res;
  try {
    res = await fetch(`${cfg.base}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${cfg.key}` },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    if (err?.name === "TimeoutError" || err?.name === "AbortError") {
      throw httpError(504, "视觉模型请求超时，请稍后重试");
    }
    throw httpError(502, `无法连接视觉模型接口：${err.message}`);
  }
  const bodyText = await res.text();
  let data = null;
  try {
    data = JSON.parse(bodyText);
  } catch {}
  if (!res.ok) {
    const msg = data?.error?.message || data?.message || bodyText.slice(0, 200);
    throw httpError(502, `视觉模型接口返回错误（${res.status}）：${msg}`);
  }
  const message = data?.choices?.[0]?.message;
  let content = message?.content;
  if (Array.isArray(content)) {
    content = content.map((p) => (typeof p === "string" ? p : p?.text || "")).join("");
  }
  const text = typeof content === "string" ? content : "";
  if (!text.trim()) {
    const reason = data?.choices?.[0]?.finish_reason;
    throw httpError(502, `视觉模型返回内容为空${reason ? `（finish_reason=${reason}）` : ""}`);
  }
  return text;
}

async function callVisionJson({ system, user, images = [], maxTokens = 1800, timeoutMs = 120000 }) {
  const text = await callModelRaw({ system, user, images, maxTokens, timeoutMs });
  return extractJsonObject(text);
}

function cleanText(value, max) {
  if (value === null || value === undefined) return "";
  if (typeof value === "number" || typeof value === "boolean") return String(value).slice(0, max);
  if (Array.isArray(value)) return value.map((v) => cleanText(v, max)).filter(Boolean).join("、").slice(0, max);
  if (typeof value === "object") return JSON.stringify(value).slice(0, max);
  return String(value).trim().slice(0, max);
}

function clampNumber(value, min, max, fallback = null) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

async function prepareVisionImages(projectId, asset) {
  if (asset.kind === "image") {
    let rel = asset.source;
    let mime = asset.mime || "application/octet-stream";
    if (asset.preview) {
      rel = asset.preview;
      mime = "image/jpeg";
    } else if (![".jpg", ".jpeg", ".png", ".webp"].includes(asset.ext) || Number(asset.size) > 6 * 1024 * 1024) {
      rel = asset.thumb;
      mime = "image/jpeg";
    }
    const buf = await fsp.readFile(safeProjectPath(projectId, rel));
    return { images: [`data:${mime};base64,${buf.toString("base64")}`], frameNotes: [] };
  }
  const framesDir = path.join(projectDir(projectId), "analysis", "frames");
  await fsp.mkdir(framesDir, { recursive: true });
  const src = safeProjectPath(projectId, asset.source);
  const dur = Number(asset.duration) || 0;
  const count = dur >= 8 ? 4 : dur >= 3 ? 3 : 1;
  const fractions = count === 4 ? [0.12, 0.36, 0.6, 0.84] : count === 3 ? [0.15, 0.5, 0.85] : [0.2];
  const images = [];
  const frameNotes = [];
  for (let i = 0; i < count; i++) {
    const t = Math.max(0.05, Math.min(dur * fractions[i], Math.max(0.05, dur - 0.1)));
    const out = path.join(framesDir, `${asset.id}_f${i + 1}.jpg`);
    const r = await runProcess(
      "ffmpeg",
      ["-v", "error", "-y", "-ss", String(t), "-i", src, "-frames:v", "1", "-vf", "scale='if(gt(iw,768),768,iw)':-2", "-q:v", "4", out],
      { timeoutMs: 45000 },
    );
    if (r.code === 0 && fs.existsSync(out)) {
      const st = await fsp.stat(out);
      if (st.size > 0) {
        const buf = await fsp.readFile(out);
        images.push(`data:image/jpeg;base64,${buf.toString("base64")}`);
        frameNotes.push(`第${images.length}帧 t=${t.toFixed(2)}s`);
      }
    }
  }
  if (!images.length) throw httpError(422, "视频抽帧失败，无法进行视觉分析（视频可能损坏或编码不受支持）");
  return { images, frameNotes };
}

async function analyzeAssetVision(projectId, asset) {
  const cfg = getVisionConfig();
  const { images, frameNotes } = await prepareVisionImages(projectId, asset);
  const system =
    "你是短视频素材分析助手。你只返回一个 JSON 对象，不要输出解释、Markdown 或代码块。字段要求：" +
    "summary（字符串，1-2 句画面内容概述）、content（字符串，具体描述画面中的人、物、动作、情绪）、" +
    "scene（字符串，拍摄场景）、subjects（字符串数组，主要主体）、" +
    "qualityScore（数字 1-10，画面质量分）、quality（字符串，画面质量评价：清晰度、光线、构图）、" +
    "recommendedUse（字符串，推荐使用位置，例如开场钩子、中段叙事、转场、结尾）、" +
    "highlights（数组，仅视频填写精彩片段时间，元素为 {\"start\":秒,\"end\":秒,\"reason\":\"原因\"}，最多 3 段；图片返回空数组）、" +
    "score（数字 1-10，素材综合评分）、tags（字符串数组，内容标签）。所有时间必须在 0 到视频总时长之间。";
  const info =
    `素材信息：文件名《${asset.filename}》，类型：${asset.kind === "video" ? "视频" : "图片"}，分辨率 ${asset.width}×${asset.height}` +
    (asset.kind === "video" ? `，时长 ${asset.duration} 秒，帧率 ${asset.fps || "未知"} fps` : "") +
    "。";
  const user =
    info +
    (asset.kind === "video"
      ? `\n下面按时间顺序提供 ${images.length} 帧画面（${frameNotes.join("、")}），请结合画面帧分析视频内容。`
      : "\n请分析这张图片。") +
    "\n严格按要求的字段输出单个 JSON 对象。";
  const obj = await callVisionJson({ system, user, images, maxTokens: 1600 });
  const score = clampNumber(obj.score, 0, 10, null);
  const qScore = clampNumber(obj.qualityScore ?? obj.quality_score, 0, 10, null);
  const highlights = [];
  if (asset.kind === "video" && Array.isArray(obj.highlights)) {
    for (const h of obj.highlights.slice(0, 3)) {
      if (!h || typeof h !== "object") continue;
      let s = Number(h.start ?? h.start_seconds);
      let e = Number(h.end ?? h.end_seconds);
      if (!Number.isFinite(s) || !Number.isFinite(e)) continue;
      s = Math.max(0, Math.min(s, Number(asset.duration) || 0));
      e = Math.max(0, Math.min(e, Number(asset.duration) || 0));
      if (e - s < 0.3) continue;
      highlights.push({ start: round3(s), end: round3(e), reason: cleanText(h.reason, 120) });
    }
  }
  const tags = Array.isArray(obj.tags) ? obj.tags.slice(0, 8).map((x) => cleanText(x, 20)).filter(Boolean) : [];
  const subjects = Array.isArray(obj.subjects) ? obj.subjects.slice(0, 6).map((x) => cleanText(x, 40)).filter(Boolean) : [];
  return {
    status: "done",
    model: cfg.model,
    analyzedAt: new Date().toISOString(),
    summary: cleanText(obj.summary, 200),
    content: cleanText(obj.content, 600),
    scene: cleanText(obj.scene, 120),
    subjects,
    qualityScore: qScore ?? score,
    quality: cleanText(obj.quality ?? obj.quality_comment, 260),
    recommendedUse: cleanText(obj.recommendedUse ?? obj.recommended_use ?? obj.recommendedPosition, 180),
    highlights,
    score: score ?? qScore,
    tags,
    videoFrames: asset.kind === "video" ? images.length : 0,
  };
}

async function saveAssetAnalysis(projectId, assetId, analysis) {
  let result = null;
  await enqueueWrite(projectId, async () => {
    const cur = await readProject(projectId);
    if (!cur) throw httpError(404, "项目不存在");
    const target = (cur.assets || []).find((a) => a.id === assetId);
    if (!target) throw httpError(404, "素材不存在");
    target.analysis = analysis;
    cur.updatedAt = new Date().toISOString();
    await writeProjectAtomic(cur);
    result = { project: cur, asset: target };
  });
  return result;
}

async function handleAnalyzeRequest(req, res, projectId, asset) {
  const body = await readJsonBody(req).catch(() => ({}));
  const force = Boolean(body?.force);
  if (asset.analysis?.status === "done" && !force) {
    const project = await readProject(projectId);
    return sendJson(res, 200, { project, asset, cached: true });
  }
  let analysis;
  try {
    analysis = await analyzeAssetVision(projectId, asset);
  } catch (err) {
    const failed = {
      status: "error",
      model: ENV.VISION_MODEL || null,
      error: err.message || "分析失败",
      analyzedAt: new Date().toISOString(),
    };
    await saveAssetAnalysis(projectId, asset.id, failed).catch(() => {});
    throw err;
  }
  const saved = await saveAssetAnalysis(projectId, asset.id, analysis);
  log("视觉分析完成", asset.filename, `score=${analysis.score}`);
  sendJson(res, 200, { project: saved.project, asset: saved.asset, cached: false });
}

function getStoryboardCandidates(project) {
  return (project.assets || []).filter(
    (a) => a.selected !== false && a.status !== "excluded" && (a.kind === "image" || a.kind === "video"),
  );
}

function validateManualShots(project, rawShots) {
  if (!Array.isArray(rawShots)) throw httpError(400, "shots 必须是数组");
  if (rawShots.length > 50) throw httpError(400, "镜头数量不能超过 50 个");
  const assetMap = new Map((project.assets || []).map((a) => [a.id, a]));
  const usedIds = new Set();
  return rawShots.map((raw, i) => {
    const label = `镜头 ${i + 1}`;
    if (!raw || typeof raw !== "object") throw httpError(400, `${label}：数据格式不正确`);
    const asset = assetMap.get(raw.assetId);
    if (!asset) throw httpError(400, `${label}：素材不存在（assetId=${raw.assetId}）`);
    let start = Number(raw.start);
    let end = Number(raw.end);
    if (!Number.isFinite(start) || !Number.isFinite(end)) throw httpError(400, `${label}：起止时间必须是数字`);
    if (start < 0) throw httpError(400, `${label}：开始时间不能小于 0`);
    if (end <= start) throw httpError(400, `${label}：结束时间必须大于开始时间`);
    if (asset.kind === "video") {
      const max = Number(asset.duration) || 0;
      if (end > max + 0.05) throw httpError(400, `${label}：结束时间 ${end}s 超出素材时长 ${round3(max)}s`);
      if (end > max) end = max;
      if (start >= end) start = Math.max(0, end - 0.05);
    } else {
      if (end > 60) throw httpError(400, `${label}：图片展示时长不能超过 60 秒`);
      start = 0;
    }
    if (end - start < 0.2) throw httpError(400, `${label}：镜头时长至少 0.2 秒`);
    let id = typeof raw.id === "string" && /^s_[a-zA-Z0-9]{4,24}$/.test(raw.id) && !usedIds.has(raw.id)
      ? raw.id
      : `s_${crypto.randomBytes(3).toString("hex")}`;
    usedIds.add(id);
    return {
      id,
      assetId: asset.id,
      start: round3(start),
      end: round3(end),
      description: cleanText(raw.description, 500),
      animation: cleanText(raw.animation, 160),
      transition: cleanText(raw.transition, 160),
      subtitle: cleanText(raw.subtitle, 200),
    };
  });
}

function normalizeAiShots(project, candidates, rawShots) {
  const candidateMap = new Map(candidates.map((a) => [a.id, a]));
  const out = [];
  const usage = new Map();
  const ids = new Set();
  for (const raw of Array.isArray(rawShots) ? rawShots.slice(0, 40) : []) {
    if (!raw || typeof raw !== "object") continue;
    const asset = candidateMap.get(raw.assetId);
    if (!asset) continue;
    if ((usage.get(asset.id) || 0) >= 2) continue;
    let start = Number(raw.start);
    let end = Number(raw.end);
    if (!Number.isFinite(start) || !Number.isFinite(end)) continue;
    if (asset.kind === "video") {
      const max = Number(asset.duration) || 0;
      start = Math.max(0, Math.min(start, max));
      end = Math.max(0, Math.min(end, max));
      if (end - start < 0.4) continue;
    } else {
      start = 0;
      end = end > 0 ? Math.min(end, 15) : 3;
      if (end < 0.5) end = 0.5;
    }
    let id;
    do {
      id = `s_${crypto.randomBytes(3).toString("hex")}`;
    } while (ids.has(id));
    ids.add(id);
    usage.set(asset.id, (usage.get(asset.id) || 0) + 1);
    out.push({
      id,
      assetId: asset.id,
      start: round3(start),
      end: round3(end),
      description: cleanText(raw.description, 500) || cleanText(asset.analysis?.summary, 200) || asset.filename,
      animation: cleanText(raw.animation, 160) || "无",
      transition: cleanText(raw.transition, 160) || "硬切",
      subtitle: cleanText(raw.subtitle, 200),
    });
  }
  return out;
}

async function handleGenerateStoryboard(req, res, projectId) {
  const project = await readProject(projectId);
  if (!project) return sendError(res, 404, "项目不存在");
  await readJsonBody(req).catch(() => ({}));
  const candidates = getStoryboardCandidates(project);
  if (!candidates.length) {
    return sendError(res, 400, "没有可用于分镜的素材：请导入素材并在素材分析区勾选“用于分镜”（被排除的素材不会参与）");
  }
  const cfg = getVisionConfig();
  const list = candidates.map((a) => ({
    id: a.id,
    filename: a.filename,
    kind: a.kind,
    width: a.width,
    height: a.height,
    duration: a.kind === "video" ? a.duration : null,
    fps: a.kind === "video" ? a.fps : null,
    analysis:
      a.analysis?.status === "done"
        ? {
            summary: a.analysis.summary,
            content: a.analysis.content,
            scene: a.analysis.scene,
            qualityScore: a.analysis.qualityScore,
            recommendedUse: a.analysis.recommendedUse,
            highlights: a.analysis.highlights,
            score: a.analysis.score,
          }
        : null,
  }));
  const settings = project.settings || {};
  const system =
    "你是短视频分镜策划助手。根据给定素材清单生成一条适合抖音的短视频分镜脚本。只返回一个 JSON 对象：" +
    '{"shots":[{"assetId":"素材id","start":入点秒,"end":出点秒,"description":"画面描述","animation":"动画设计","transition":"转场设计","subtitle":"字幕内容"}]}。' +
    "规则：1. 只能使用清单中出现的 assetId，同一素材最多使用 2 次。2. 视频镜头的 start/end 必须在 0 到该素材 duration 秒之间且 end>start，优先使用 analysis.highlights 中的片段；" +
    "图片素材 start 固定为 0，end 为展示时长（建议 2-4 秒）。3. 镜头 5-12 个，根据素材数量合理规划并尽量用上大部分素材；开头前两个镜头要有开场钩子。4. description 用一句具体的中文描述画面；" +
    "animation 描述画面动效（如：缓慢推近、左侧滑入、文字渐显、固定机位、无）；transition 为与下一镜头的转场（如：硬切、叠化、淡入淡出、闪白、左滑）；subtitle 为字幕/花字内容，每条不超过 16 个汉字，可为空字符串。5. 时间单位为秒，最多保留两位小数。不要输出 JSON 以外的任何内容。";
  const user =
    `项目制式：${settings.aspectRatio || "9:16"}，${settings.fps || 30}fps，目标分辨率 ${settings.resolution || "1080x1920"}。\n` +
    `可用素材清单（JSON 数组）：\n${JSON.stringify(list, null, 1)}\n` +
    `请生成分镜 JSON。`;
  const obj = await callVisionJson({ system, user, images: [], maxTokens: 2800, timeoutMs: 120000 });
  const shots = normalizeAiShots(project, candidates, obj?.shots);
  if (!shots.length) throw httpError(502, "模型返回的分镜无效：没有可用镜头");
  let updated = null;
  await enqueueWrite(projectId, async () => {
    const cur = await readProject(projectId);
    if (!cur) throw httpError(404, "项目不存在");
    cur.storyboard = { status: "generated", source: "ai", model: cfg.model, generatedAt: new Date().toISOString(), shots };
    cur.updatedAt = new Date().toISOString();
    await writeProjectAtomic(cur);
    updated = cur;
  });
  log("生成分镜", projectId, `${shots.length} 个镜头`);
  sendJson(res, 200, { project: updated, model: cfg.model, shotsCount: shots.length });
}

function readJianyingStatus() {
  const cfgPath = ENV.JIANYING_MCP_CONFIG || "";
  try {
    const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
    const dll = path.join(cfg.install_dir || "", "videoeditor.dll");
    return {
      configured: Boolean(cfg.install_dir && fs.existsSync(dll)),
      installDir: cfg.install_dir || null,
      draftRoot: cfg.draft_root || null,
    };
  } catch {
    return { configured: false, installDir: null, draftRoot: null };
  }
}

function readDouyinStatus() {
  let localDatabase = { exists: false, lastModified: null };
  try {
    const st = fs.statSync(DOUYIN_DB);
    localDatabase = { exists: true, lastModified: st.mtime.toISOString() };
  } catch {}
  const base = {
    source: "douyin_creator MCP",
    localDatabase,
    loginStatus: null,
    lastLoginCheckAt: null,
    lastSyncAt: null,
    lastSyncStatus: null,
    lastSyncType: null,
    freshness: null,
  };
  if (!localDatabase.exists) {
    return {
      ...base,
      connected: false,
      detail: "未找到 douyin_creator MCP 的本地数据缓存库（douyin.sqlite），未读取任何账号数据。",
    };
  }
  let db;
  try {
    db = new DatabaseSync(DOUYIN_DB, { readOnly: true });
    const snap = db.prepare("SELECT status, created_at FROM browser_snapshots ORDER BY created_at DESC LIMIT 1").get();
    const job = db
      .prepare(
        "SELECT id, job_type, status, started_at, finished_at FROM sync_jobs ORDER BY COALESCE(finished_at, started_at) DESC LIMIT 1",
      )
      .get();
    const loggedIn = snap && snap.status === "logged_in";
    const capturedAt = snap?.created_at || null;
    const ageHours = capturedAt ? Math.max(0, (Date.now() - new Date(capturedAt).getTime()) / 3600000) : null;
    const isStale = ageHours === null ? true : ageHours > 24;
    const freshness = { capturedAt, ageHours: ageHours === null ? null : Math.round(ageHours * 10) / 10, isStale, ttlHours: 24 };
    const lastSyncAt = job?.finished_at || job?.started_at || null;
    let detail;
    if (loggedIn) {
      detail = isStale
        ? `已连接 douyin_creator MCP 缓存库（登录快照 logged_in），但最近一次同步快照为 ${fmtLocal(capturedAt)}，已超过 24 小时未更新；以下展示的是该缓存时刻的真实数据，不代表当前实时数据。`
        : `已连接 douyin_creator MCP 缓存库（登录快照 logged_in），最近同步 ${fmtLocal(lastSyncAt)}。`;
    } else {
      detail = "douyin_creator MCP 缓存库存在，但没有已登录的快照记录；未读取任何账号数据。";
    }
    return {
      ...base,
      connected: Boolean(loggedIn),
      loginStatus: snap?.status || null,
      lastLoginCheckAt: capturedAt,
      lastSyncAt,
      lastSyncStatus: job?.status || null,
      lastSyncType: job?.job_type || null,
      freshness,
      detail,
    };
  } catch (err) {
    return { ...base, connected: false, detail: `读取 douyin_creator MCP 缓存库失败：${err.message}` };
  } finally {
    try {
      db?.close();
    } catch {}
  }
}

function fmtLocal(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function readDouyinOverview() {
  const status = readDouyinStatus();
  const empty = {
    status,
    videos: [],
    summary: null,
    syncJobs: [],
    coverage: null,
    warnings: [],
    account: null,
    snapshotsCount: 0,
    rawVideoRows: 0,
  };
  if (!status.localDatabase.exists) return empty;
  let db;
  try {
    db = new DatabaseSync(DOUYIN_DB, { readOnly: true });
    const rawVideoRows = db.prepare("SELECT COUNT(*) AS n FROM videos").get()?.n || 0;
    const snapshotsCount = db.prepare("SELECT COUNT(*) AS n FROM video_metric_snapshots").get()?.n || 0;
    const binding = db.prepare("SELECT account_id, anchor_count, created_at, last_verified_at FROM browser_account_bindings LIMIT 1").get();
    const rows = db
      .prepare(
        `SELECT v.video_id AS videoId, v.title AS title, v.publish_time AS publishTime, v.duration AS duration,
                v.status AS status,
                s.source AS source, s.captured_at AS capturedAt, s.play_count AS playCount, s.like_count AS likeCount,
                s.comment_count AS commentCount, s.share_count AS shareCount, s.collect_count AS collectCount,
                s.follower_gain AS followerGain, s.completion_rate AS completionRate,
                s.five_second_completion_rate AS fiveSecondCompletionRate,
                s.average_watch_duration_seconds AS averageWatchDurationSeconds,
                s.exposure_count AS exposureCount, s.quality AS quality,
                s.missing_reason_json AS missingReasonJson,
                d.like_rate AS likeRate, d.comment_rate AS commentRate, d.share_rate AS shareRate,
                d.collect_rate AS collectRate, d.interaction_rate AS interactionRate
         FROM videos v
         LEFT JOIN video_metric_snapshots s ON s.id = (
           SELECT s2.id FROM video_metric_snapshots s2
           WHERE s2.video_id = v.id
           ORDER BY s2.captured_at DESC, s2.created_at DESC LIMIT 1
         )
         LEFT JOIN video_derived_metrics d ON d.snapshot_id = s.id
         WHERE v.video_id IS NOT NULL
         ORDER BY v.publish_time DESC`,
      )
      .all();
    const num = (x) => (x === null || x === undefined ? null : Number(x));
    const videos = rows.map((r) => {
      let missingReason = null;
      try {
        const parsed = r.missingReasonJson ? JSON.parse(r.missingReasonJson) : null;
        if (parsed && Object.keys(parsed).length) missingReason = parsed;
      } catch {}
      return {
        videoId: r.videoId,
        title: r.title || "",
        publishAt: r.publishTime ? new Date(Number(r.publishTime) * 1000).toISOString() : null,
        durationSeconds: num(r.duration),
        status: r.status || null,
        hasSnapshot: Boolean(r.snapshotId || r.capturedAt),
        source: r.source || null,
        capturedAt: r.capturedAt || null,
        playCount: num(r.playCount),
        likeCount: num(r.likeCount),
        commentCount: num(r.commentCount),
        shareCount: num(r.shareCount),
        collectCount: num(r.collectCount),
        followerGain: num(r.followerGain),
        completionRate: num(r.completionRate),
        fiveSecondCompletionRate: num(r.fiveSecondCompletionRate),
        averageWatchDurationSeconds: num(r.averageWatchDurationSeconds),
        exposureCount: num(r.exposureCount),
        likeRate: num(r.likeRate),
        commentRate: num(r.commentRate),
        shareRate: num(r.shareRate),
        collectRate: num(r.collectRate),
        interactionRate: num(r.interactionRate),
        missingReason,
      };
    });
    const sumField = (key) => {
      let total = 0;
      let count = 0;
      for (const v of videos) {
        if (typeof v[key] === "number" && Number.isFinite(v[key])) {
          total += v[key];
          count += 1;
        }
      }
      return { total, count };
    };
    const avgField = (key) => {
      let total = 0;
      let count = 0;
      for (const v of videos) {
        if (typeof v[key] === "number" && Number.isFinite(v[key])) {
          total += v[key];
          count += 1;
        }
      }
      return { avg: count ? total / count : null, count };
    };
    const plays = sumField("playCount");
    const likes = sumField("likeCount");
    const comments = sumField("commentCount");
    const shares = sumField("shareCount");
    const collects = sumField("collectCount");
    const followers = sumField("followerGain");
    const completion = avgField("completionRate");
    const fiveSec = avgField("fiveSecondCompletionRate");
    const watch = avgField("averageWatchDurationSeconds");
    const interactions = likes.total + comments.total + shares.total + collects.total;
    const summary = {
      videos: videos.length,
      snapshots: snapshotsCount,
      rawVideoRows,
      totals: {
        playCount: plays,
        likeCount: likes,
        commentCount: comments,
        shareCount: shares,
        collectCount: collects,
        followerGain: followers,
      },
      rates: {
        likeRate: plays.total > 0 ? likes.total / plays.total : null,
        commentRate: plays.total > 0 ? comments.total / plays.total : null,
        shareRate: plays.total > 0 ? shares.total / plays.total : null,
        collectRate: plays.total > 0 ? collects.total / plays.total : null,
        interactionRate: plays.total > 0 ? interactions / plays.total : null,
      },
      averages: {
        completionRate: completion.avg,
        completionCount: completion.count,
        fiveSecondCompletionRate: fiveSec.avg,
        fiveSecondCompletionCount: fiveSec.count,
        averageWatchDurationSeconds: watch.avg,
        averageWatchDurationCount: watch.count,
      },
    };
    const syncJobs = db
      .prepare(
        "SELECT id, account_id, job_type, status, started_at, finished_at, error_type, progress_json, coverage_json FROM sync_jobs ORDER BY COALESCE(finished_at, started_at) DESC LIMIT 6",
      )
      .all()
      .map((j) => {
        let progress = null;
        let coverage = null;
        try {
          progress = j.progress_json ? JSON.parse(j.progress_json) : null;
        } catch {}
        try {
          coverage = j.coverage_json ? JSON.parse(j.coverage_json) : null;
        } catch {}
        return {
          id: j.id,
          accountId: j.account_id,
          jobType: j.job_type,
          status: j.status,
          startedAt: j.started_at,
          finishedAt: j.finished_at,
          errorType: j.error_type || null,
          progress,
          coverage,
        };
      });
    const latestSyncWithCoverage = syncJobs.find((j) => j.status === "completed" && j.coverage) || syncJobs.find((j) => j.coverage);
    const coverage = latestSyncWithCoverage?.coverage || null;
    const warnings = [];
    if (status.freshness?.isStale) {
      const days = status.freshness.ageHours !== null ? (status.freshness.ageHours / 24).toFixed(1) : "?";
      warnings.push(`缓存快照已超过 ${status.freshness.ttlHours} 小时 TTL（约 ${days} 天前采集），以下数据不代表当前实时表现，如需最新数据请在 douyin_creator MCP 中重新同步。`);
    }
    if (coverage?.field_coverage) {
      const low = Object.entries(coverage.field_coverage)
        .filter(([, v]) => typeof v === "number" && v < 0.6)
        .map(([k, v]) => `${k} ${Math.round(v * 100)}%`);
      if (low.length) warnings.push(`部分指标覆盖率低于 60%（${low.join("、")}），分析时应降低置信度；表中缺失值显示为“—”，不估算、不补零。`);
    }
    if (rawVideoRows > videos.length) {
      warnings.push(`缓存库中共 ${rawVideoRows} 条原始视频记录，其中 ${videos.length} 条带有 video_id；缺少 video_id 的记录未纳入统计。`);
    }
    return {
      status,
      videos,
      summary,
      syncJobs,
      coverage,
      warnings,
      account: binding
        ? {
            accountId: binding.account_id,
            anchorCount: binding.anchor_count,
            createdAt: binding.created_at,
            lastVerifiedAt: binding.last_verified_at,
          }
        : null,
      snapshotsCount,
      rawVideoRows,
    };
  } catch (err) {
    return { ...empty, error: err.message, warnings: [`读取抖音缓存数据失败：${err.message}`] };
  } finally {
    try {
      db?.close();
    } catch {}
  }
}

/* ---------------- 第五阶段：Remotion 动画制作区 ---------------- */

const MOTION_SIZES = {
  "1080x1920": [1080, 1920],
  "1920x1080": [1920, 1080],
  "1080x1080": [1080, 1080],
};
const MOTION_GEN_FPS = 30;

let motionBuildPromise = null;

function runMotionBuild() {
  if (motionBuildPromise) return motionBuildPromise;
  const p = (async () => {
    const r = await runProcess(process.execPath, [MOTION_BUILD_SCRIPT], {
      timeoutMs: 120000,
      cwd: __dirname,
    });
    if (r.spawnError) return { ok: false, error: `无法启动构建脚本：${r.spawnError}` };
    if (r.timedOut) return { ok: false, error: "预览包构建超时（120 秒）" };
    if (r.code !== 0) {
      const msg = firstLine(r.stderr) || firstLine(r.stdout) || `构建脚本退出码 ${r.code}`;
      return { ok: false, error: msg.replace(/^\[motion-preview\]\s*build failed:\s*/i, "").slice(0, 400) };
    }
    return { ok: true };
  })();
  motionBuildPromise = p;
  p.finally(() => {
    if (motionBuildPromise === p) motionBuildPromise = null;
  }).catch(() => {});
  return p;
}

async function readMotionManifest() {
  try {
    const data = JSON.parse(await fsp.readFile(MOTION_MANIFEST, "utf8"));
    return { items: Array.isArray(data.items) ? data.items : [] };
  } catch {
    return { items: [] };
  }
}

async function writeMotionManifest(manifest) {
  await fsp.writeFile(MOTION_MANIFEST, JSON.stringify(manifest, null, 2) + "\n", "utf8");
}

async function getMotionCatalog() {
  if (!fs.existsSync(MOTION_CATALOG) || !fs.existsSync(MOTION_BUNDLE)) {
    const built = await runMotionBuild();
    if (!built.ok) throw httpError(500, `动画预览包构建失败：${built.error}`);
  }
  try {
    return JSON.parse(await fsp.readFile(MOTION_CATALOG, "utf8"));
  } catch {
    throw httpError(500, "动画组合目录损坏，请重新构建预览包");
  }
}

const MOTION_GEN_SYSTEM = `你是资深的 Remotion 动效工程师，为竖屏短视频制作透明底的高级动画组件。
请严格遵守以下要求：
1. 只输出一个完整的 TSX 组件文件代码。可以用一个 \`\`\`tsx 代码块包裹，不要输出任何解释文字。
2. 只能从 "react" 和 "remotion" 导入模块，例如：import React from "react"; import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, spring, Easing, Sequence, random } from "remotion";。禁止导入其他模块，禁止 require、动态 import、fetch、eval、Function、document、window、process、localStorage、staticFile，禁止引用任何外部网络资源或本地文件。
3. 必须使用 useCurrentFrame() 驱动动画，并配合 interpolate / spring / Easing 完成入场、停顿、出场；所有动画只能基于帧号计算，禁止 CSS animation/transition、setTimeout、setInterval、requestAnimationFrame。
4. 必须使用 export default function 组件名() {} 默认导出无 props 的函数组件。根节点使用 <AbsoluteFill>，默认透明背景（不要整屏不透明底色，除非用户明确要求背景）。
5. 画布尺寸、帧率、总时长由外层 Player 提供，可用 useVideoConfig() 读取 width、height、fps、durationInFrames；所有元素必须位于画面安全区内，不溢出。
6. 只使用内联 style 和 SVG，不引入外部字体或图片；字体使用 system-ui, "Microsoft YaHei", sans-serif。配色克制高级、有设计细节（渐变、光晕、描边、阴影、缓动），避免廉价模板感。
7. 代码必须是合法可编译的 TSX（可含轻量类型标注），不要出现未定义变量，不要写多余文本。
8. 画面文案默认使用简体中文（除非用户指定其他语言），文案精炼有质感。`;

function deriveMotionName(prompt) {
  const cleaned = String(prompt || "").replace(/\s+/g, " ").trim();
  const first = cleaned.split(/[，。；;,.!！?？：:\n]/)[0].trim() || cleaned;
  return first.length > 18 ? first.slice(0, 18) + "…" : first;
}

async function handleMotionGenerate(req, res) {
  const body = await readJsonBody(req).catch(() => ({}));
  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  if (!prompt) throw httpError(400, "请填写动画描述");
  if (prompt.length > 600) throw httpError(400, "动画描述最长 600 字");
  const durationSeconds = Number(body.durationSeconds ?? 4);
  if (!Number.isFinite(durationSeconds) || durationSeconds < 1 || durationSeconds > 15) {
    throw httpError(400, "动画时长需在 1–15 秒之间");
  }
  const sizeKey = String(body.size || "1080x1920");
  const dims = MOTION_SIZES[sizeKey];
  if (!dims) throw httpError(400, "画面尺寸仅支持 1080x1920 / 1920x1080 / 1080x1080");
  const cfg = getVisionConfig();
  const fps = MOTION_GEN_FPS;
  const durationInFrames = Math.round(durationSeconds * fps);
  const [width, height] = dims;

  const userBase = `用户需求：${prompt}
画布：宽 ${width}px，高 ${height}px，${fps}fps，共 ${durationInFrames} 帧（约 ${durationSeconds} 秒）。
请输出完整 TSX 组件代码（单个 tsx 代码块）。`;

  let lastError = "";
  let attempts = 0;
  for (let attempt = 0; attempt < 2; attempt++) {
    attempts++;
    const feedback = attempt === 0 ? "" : `\n\n上一次生成的代码未通过校验或编译，错误：${lastError}\n请修正后重新输出完整代码。`;
    const raw = await callModelRaw({
      system: MOTION_GEN_SYSTEM,
      user: userBase + feedback,
      maxTokens: 3600,
      timeoutMs: 120000,
      temperature: attempt === 0 ? 0.35 : 0.15,
    });
    const code = sanitizeGeneratedCode(raw);
    const checkErr = checkGeneratedCode(code);
    if (checkErr) {
      lastError = checkErr;
      continue;
    }
    const suffix = `${Date.now().toString(36)}${crypto.randomBytes(2).toString("hex")}`;
    const id = `gen_${suffix}`;
    const fileName = `Gen_${suffix}.tsx`;
    await fsp.mkdir(MOTION_GENERATED_DIR, { recursive: true });
    const absFile = path.join(MOTION_GENERATED_DIR, fileName);
    await fsp.writeFile(absFile, code.endsWith("\n") ? code : code + "\n", "utf8");
    const item = {
      id,
      name: deriveMotionName(prompt),
      file: fileName,
      width,
      height,
      fps,
      durationInFrames,
      prompt,
      model: cfg.model,
      createdAt: new Date().toISOString(),
    };
    const manifest = await readMotionManifest();
    manifest.items.push(item);
    await writeMotionManifest(manifest);
    const built = await runMotionBuild();
    if (!built.ok) {
      const latest = await readMotionManifest();
      latest.items = latest.items.filter((x) => x.id !== id);
      await writeMotionManifest(latest);
      await fsp.rm(absFile, { force: true }).catch(() => {});
      await runMotionBuild();
      lastError = `组件编译失败：${built.error}`;
      continue;
    }
    log("生成动画组件", id, `${width}x${height}`, `${durationInFrames}帧`, `第${attempts}次尝试`);
    const catalog = await getMotionCatalog();
    sendJson(res, 200, { item, compositions: catalog, attempts });
    return;
  }
  throw httpError(422, `AI 生成的动画组件不可用（已尝试 ${attempts} 次）：${lastError}`);
}

/* ---------------- 第六阶段：视频制作管线与音频控制 ---------------- */

function getTargetFormat(project) {
  const s = project.settings || {};
  const ratio = ASPECT_RATIOS.includes(s.aspectRatio) ? s.aspectRatio : "9:16";
  let width;
  let height;
  const m = /^(\d{3,4})x(\d{3,4})$/.exec(String(s.resolution || ""));
  if (m) {
    width = Number(m[1]);
    height = Number(m[2]);
  } else {
    [width, height] = ratio === "16:9" ? [1920, 1080] : ratio === "1:1" ? [1080, 1080] : [1080, 1920];
  }
  width -= width % 2;
  height -= height % 2;
  const fps = FPS_VALUES.includes(Number(s.fps)) ? Number(s.fps) : 30;
  return { width, height, fps, aspectRatio: ratio, resolution: `${width}x${height}` };
}

function buildTimeline(project) {
  const shots = Array.isArray(project.storyboard?.shots) ? project.storyboard.shots : [];
  if (!shots.length) {
    throw httpError(422, "还没有分镜镜头：请先到「分镜规划」生成或编辑分镜，再进行视频制作");
  }
  const assetMap = new Map((project.assets || []).map((a) => [a.id, a]));
  const pdir = projectDir(project.id);
  const items = [];
  let t = 0;
  shots.forEach((s, i) => {
    const asset = assetMap.get(s.assetId);
    if (!asset) {
      throw httpError(422, `镜头 ${i + 1} 的素材已从项目中移除，请先到「分镜规划」修正后再制作`);
    }
    if (asset.kind !== "image" && asset.kind !== "video") {
      throw httpError(422, `镜头 ${i + 1} 的素材类型不受支持`);
    }
    const start = Number(s.start);
    const end = Number(s.end);
    const dur = end - start;
    if (!Number.isFinite(start) || !Number.isFinite(end) || dur <= 0.05) {
      throw httpError(422, `镜头 ${i + 1} 的起止时间无效`);
    }
    let itemKind = asset.kind;
    let itemAsset = asset;
    let sourceAbs = path.join(pdir, asset.source);
    let itemStart = start;
    let live = false;
    if (asset.kind === "image") {
      const liveVideo = asset.liveVideoId ? assetMap.get(asset.liveVideoId) : null;
      const container = String(asset.format?.container || "").toUpperCase();
      const heifLike = container === "HEIF" || container === "HEIC" || [".heic", ".heif"].includes(asset.ext);
      if (liveVideo && liveVideo.kind === "video") {
        // 实况照片（HEIC + 同名 MOV）：按动态视频渲染
        itemKind = "video";
        itemAsset = liveVideo;
        sourceAbs = path.join(pdir, liveVideo.source);
        itemStart = 0;
        live = true;
      } else if (heifLike) {
        const fallback = asset.preview || asset.thumb;
        if (fallback) sourceAbs = path.join(pdir, fallback);
      }
    }
    items.push({
      index: i,
      shotId: s.id,
      shot: s,
      asset: itemAsset,
      kind: itemKind,
      live,
      start: itemStart,
      end,
      duration: round3(dur),
      timelineStart: round3(t),
      timelineEnd: round3(t + dur),
      sourceAbs,
      subtitle: String(s.subtitle || "").trim(),
    });
    t += dur;
  });
  return { items, duration: round3(t) };
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

function srtTime(sec) {
  let ms = Math.max(0, Math.round(Number(sec) * 1000));
  const h = Math.floor(ms / 3600000);
  ms -= h * 3600000;
  const m = Math.floor(ms / 60000);
  ms -= m * 60000;
  const s = Math.floor(ms / 1000);
  ms -= s * 1000;
  return `${pad2(h)}:${pad2(m)}:${pad2(s)},${String(ms).padStart(3, "0")}`;
}

function assTime(sec) {
  const totalCs = Math.max(0, Math.round(Number(sec) * 100));
  const cs = totalCs % 100;
  const totalS = Math.floor(totalCs / 100);
  const s = totalS % 60;
  const m = Math.floor(totalS / 60) % 60;
  const h = Math.floor(totalS / 3600);
  return `${h}:${pad2(m)}:${pad2(s)}.${pad2(cs)}`;
}

function buildSrt(items) {
  const lines = [];
  let n = 1;
  for (const it of items) {
    if (!it.subtitle) continue;
    lines.push(String(n++), `${srtTime(it.timelineStart)} --> ${srtTime(it.timelineEnd)}`, it.subtitle, "");
  }
  return lines.join("\n");
}

function assEscape(text) {
  return String(text)
    .replace(/\\/g, "\\\\")
    .replace(/\{/g, "（")
    .replace(/\}/g, "）")
    .replace(/\r?\n/g, "\\N");
}

function buildAss(items, target) {
  const W = target.width;
  const H = target.height;
  const portrait = H > W;
  const fontSize = Math.round(Math.min(W, H) * (portrait ? 0.058 : 0.07));
  const marginV = Math.round(H * (portrait ? 0.13 : 0.09));
  const marginH = Math.round(W * 0.07);
  const outline = Math.max(3, Math.round(fontSize * 0.07));
  const lines = [
    "[Script Info]",
    "ScriptType: v4.00+",
    `PlayResX: ${W}`,
    `PlayResY: ${H}`,
    "WrapStyle: 0",
    "ScaledBorderAndShadow: yes",
    "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    `Style: Default,Microsoft YaHei,${fontSize},&H00FFFFFF,&H000000FF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,${outline},0,2,${marginH},${marginH},${marginV},1`,
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
  ];
  for (const it of items) {
    if (!it.subtitle) continue;
    lines.push(
      `Dialogue: 0,${assTime(it.timelineStart)},${assTime(it.timelineEnd)},Default,,0,0,0,,${assEscape(it.subtitle)}`,
    );
  }
  return lines.join("\n") + "\n";
}

function summarizeProcessError(stderr, fallback = "") {
  const text = String(stderr || "").trim();
  if (!text) return fallback;
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/\x1b\[[0-9;]*m/g, "").trim())
    .filter((l) => l && !/PackFileCacheStrategy|Caching failed/i.test(l));
  const errLine = [...lines].reverse().find((l) => /error|failed|invalid|unexpected/i.test(l));
  const picked = errLine || lines[lines.length - 1] || fallback;
  return picked.slice(0, 320);
}

async function runFfmpegOrThrow(args, { cwd, timeoutMs = 120000, label = "FFmpeg" } = {}) {
  const r = await runProcess("ffmpeg", ["-hide_banner", "-nostdin", "-v", "error", "-y", ...args], {
    cwd,
    timeoutMs,
  });
  if (r.spawnError) throw httpError(500, `${label}：无法启动 FFmpeg（${r.spawnError}）`);
  if (r.timedOut) throw httpError(504, `${label}：处理超时（${Math.round(timeoutMs / 1000)} 秒）`);
  if (r.code !== 0) {
    throw httpError(500, `${label}失败：${summarizeProcessError(r.stderr, `退出码 ${r.code}`)}`);
  }
  return r;
}

async function renderSegment(item, index, target, outAbs) {
  const W = target.width;
  const H = target.height;
  const fps = target.fps;
  const dur = item.duration;
  const vf = `scale=${W}:${H}:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2:color=black,setsar=1,fps=${fps},format=yuv420p`;
  const args = [];
  const hasAudio = item.kind === "video" && item.asset.audio;
  if (item.kind === "video") {
    if (item.live) {
      args.push("-stream_loop", "-1", "-ss", "0", "-t", String(dur), "-i", item.sourceAbs);
    } else {
      args.push("-ss", String(item.start), "-t", String(dur), "-i", item.sourceAbs);
    }
  } else {
    args.push("-loop", "1", "-t", String(dur), "-i", item.sourceAbs);
  }
  if (hasAudio) {
    args.push(
      "-filter_complex",
      `[0:v]${vf}[v];[0:a]aresample=48000:async=1:first_pts=0,aformat=channel_layouts=stereo,apad[a]`,
      "-map",
      "[v]",
      "-map",
      "[a]",
    );
  } else {
    args.push(
      "-f",
      "lavfi",
      "-t",
      String(dur),
      "-i",
      "anullsrc=r=48000:cl=stereo",
      "-filter_complex",
      `[0:v]${vf}[v]`,
      "-map",
      "[v]",
      "-map",
      "1:a",
    );
  }
  args.push(
    "-t",
    String(dur),
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-crf",
    "20",
    "-pix_fmt",
    "yuv420p",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-ar",
    "48000",
    "-ac",
    "2",
    "-movflags",
    "+faststart",
    outAbs,
  );
  await runFfmpegOrThrow(args, {
    timeoutMs: Math.max(120000, Math.ceil(dur * 20000)),
    label: `镜头 ${index + 1} 裁剪`,
  });
}

async function buildBaseVideo(project, timeline, target, pdir, workDir, onProgress) {
  const segDir = path.join(workDir, "segments");
  await fsp.rm(segDir, { recursive: true, force: true });
  await fsp.mkdir(segDir, { recursive: true });
  const lines = [];
  for (let i = 0; i < timeline.items.length; i++) {
    const it = timeline.items[i];
    const name = `seg_${String(i).padStart(3, "0")}.mp4`;
    if (onProgress) await onProgress(i + 1, timeline.items.length, it);
    await renderSegment(it, i, target, path.join(segDir, name));
    lines.push(`file '${name}'`);
  }
  await fsp.writeFile(path.join(segDir, "concat.txt"), lines.join("\n") + "\n", "utf8");
  const baseRel = "production/work/base.mp4";
  await runFfmpegOrThrow(
    ["-f", "concat", "-safe", "0", "-i", "concat.txt", "-c", "copy", "-movflags", "+faststart", path.join(pdir, baseRel)],
    { cwd: segDir, timeoutMs: 240000, label: "拼接视频" },
  );
  const st = await fsp.stat(path.join(pdir, baseRel));
  return { file: baseRel, size: st.size };
}

function toRemotionCompId(id) {
  return String(id).replace(/[^a-zA-Z0-9一-鿿-]/g, "-");
}

async function ensureMotionSequence(project, compId, onPhase) {
  const catalog = await getMotionCatalog();
  const comp = [...(catalog.existing || []), ...(catalog.generated || [])].find((c) => c.id === compId);
  if (!comp) throw httpError(422, `动画组合不存在：${compId}`);
  const safeDir = compId.replace(/[^a-zA-Z0-9_-]/g, "_");
  const cacheDir = path.join(projectDir(project.id), "production", "motion", safeDir);
  const markerPath = path.join(cacheDir, ".done.json");
  const expected = {
    id: comp.id,
    durationInFrames: Number(comp.durationInFrames),
    fps: Number(comp.fps),
    width: Number(comp.width),
    height: Number(comp.height),
    catalogBuiltAt: catalog.builtAt || null,
  };
  try {
    const marker = JSON.parse(await fsp.readFile(markerPath, "utf8"));
    if (Object.keys(expected).every((k) => marker[k] === expected[k])) {
      const files = (await fsp.readdir(cacheDir)).filter((f) => f.endsWith(".png")).sort();
      if (files.length === expected.durationInFrames) {
        return { comp, cacheDir, pngs: files, cached: true };
      }
    }
  } catch {}
  await fsp.rm(cacheDir, { recursive: true, force: true });
  await fsp.mkdir(cacheDir, { recursive: true });
  if (onPhase) {
    await onPhase(
      `正在用 Remotion 渲染「${comp.title}」${expected.durationInFrames} 帧（${comp.width}x${comp.height} · ${comp.fps}fps）…`,
    );
  }
  const r = await runProcess(
    process.execPath,
    [
      REMOTION_CLI,
      "render",
      WORKBENCH_RENDER_ENTRY,
      toRemotionCompId(comp.id),
      cacheDir,
      "--sequence",
      "--image-format=png",
      "--frames",
      `0-${expected.durationInFrames - 1}`,
      "--public-dir=public",
      "--concurrency=2",
      "--log=error",
    ],
    {
      cwd: MOTION_DIR,
      timeoutMs: Math.min(1500000, 120000 + expected.durationInFrames * 2000),
    },
  );
  if (r.spawnError) throw httpError(500, `Remotion 渲染启动失败：${r.spawnError}`);
  if (r.timedOut) throw httpError(504, `Remotion 动画渲染超时（${expected.durationInFrames} 帧）`);
  if (r.code !== 0) {
    throw httpError(500, `Remotion 动画渲染失败：${summarizeProcessError(r.stderr, `退出码 ${r.code}`)}`);
  }
  const files = (await fsp.readdir(cacheDir)).filter((f) => f.endsWith(".png")).sort();
  if (files.length !== expected.durationInFrames) {
    throw httpError(500, `Remotion 动画帧数不完整：期望 ${expected.durationInFrames} 帧，实际 ${files.length} 帧`);
  }
  await fsp.writeFile(markerPath, JSON.stringify({ ...expected, renderedAt: new Date().toISOString() }, null, 2), "utf8");
  if (onPhase) await onPhase(`Remotion 动画「${comp.title}」渲染完成（${files.length} 帧），正在叠加到画面…`);
  return { comp, cacheDir, pngs: files, cached: false };
}

async function overlayAnimation(projectId, inputRel, outputRel, seq, opacity, target, durationSeconds) {
  const first = seq.pngs[0];
  const m = /^(.*?)(\d+)\.png$/.exec(first);
  if (!m) throw httpError(500, "Remotion 动画帧命名无法识别");
  const pattern = path.join(seq.cacheDir, `${m[1]}%0${m[2].length}d.png`);
  const args = [
    "-i",
    inputRel,
    "-framerate",
    String(seq.comp.fps || 30),
    "-start_number",
    "0",
    "-i",
    pattern,
    "-filter_complex",
    `[1:v]format=rgba,scale=${target.width}:${target.height}:force_original_aspect_ratio=decrease,colorchannelmixer=aa=${opacity}[ov];[0:v][ov]overlay=(W-w)/2:(H-h)/2:eof_action=pass:format=auto,format=yuv420p[v]`,
    "-map",
    "[v]",
    "-map",
    "0:a?",
    "-t",
    String(durationSeconds),
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-crf",
    "20",
    "-pix_fmt",
    "yuv420p",
    "-c:a",
    "copy",
    "-movflags",
    "+faststart",
    outputRel,
  ];
  await runFfmpegOrThrow(args, { cwd: projectDir(projectId), timeoutMs: 300000, label: "叠加动画" });
}

function getAudioState(project) {
  const audio = project.audio && typeof project.audio === "object" ? project.audio : {};
  const tracks = Array.isArray(audio.tracks) ? audio.tracks : [];
  const sourcePrefs =
    audio.sourcePrefs && typeof audio.sourcePrefs === "object" && !Array.isArray(audio.sourcePrefs)
      ? audio.sourcePrefs
      : {};
  let timeline = { items: [], duration: 0 };
  let timelineError = null;
  try {
    timeline = buildTimeline(project);
  } catch (err) {
    timelineError = err.message;
  }
  const sourceTracks = [];
  for (const it of timeline.items) {
    if (it.kind !== "video" || !it.asset.audio) continue;
    const pref = sourcePrefs[it.shotId] || {};
    sourceTracks.push({
      id: `src_${it.shotId}`,
      kind: "source",
      shotId: it.shotId,
      assetId: it.asset.id,
      name: `镜头 ${it.index + 1} 原声 · ${it.asset.filename}`,
      timelineStart: it.timelineStart,
      duration: it.duration,
      sourceStart: it.start,
      enabled: pref.enabled !== false,
      volume: Number.isFinite(Number(pref.volume)) ? Math.min(2, Math.max(0, Number(pref.volume))) : 1,
      fadeIn: Number.isFinite(Number(pref.fadeIn)) ? Math.min(10, Math.max(0, Number(pref.fadeIn))) : 0,
      fadeOut: Number.isFinite(Number(pref.fadeOut)) ? Math.min(10, Math.max(0, Number(pref.fadeOut))) : 0,
      info: it.asset.audio,
    });
  }
  const userTracks = tracks
    .filter((t) => t && t.kind === "user" && typeof t.id === "string")
    .map((t) => ({
      ...t,
      enabled: t.enabled !== false,
      volume: Number.isFinite(Number(t.volume)) ? Math.min(2, Math.max(0, Number(t.volume))) : 1,
      offset: Number.isFinite(Number(t.offset)) ? Math.min(600, Math.max(0, Number(t.offset))) : 0,
      fadeIn: Number.isFinite(Number(t.fadeIn)) ? Math.min(10, Math.max(0, Number(t.fadeIn))) : 0,
      fadeOut: Number.isFinite(Number(t.fadeOut)) ? Math.min(10, Math.max(0, Number(t.fadeOut))) : 0,
      loop: Boolean(t.loop),
    }));
  const bgmEnabled = userTracks.some((t) => t.enabled);
  return {
    bgmEnabled,
    sourcePrefs,
    sourceTracks,
    userTracks,
    timeline: {
      durationSeconds: round3(timeline.duration),
      shotCount: timeline.items.length,
      error: timelineError,
    },
    mix: audio.mix || null,
    stems: Array.isArray(audio.stems) ? audio.stems : [],
    tracksManifest: audio.tracksManifest || null,
  };
}

function audioFadeFilter(fadeIn, fadeOut, startSec, TL) {
  let s = "";
  const fi = Math.max(0, Math.min(10, Number(fadeIn) || 0));
  const fo = Math.max(0, Math.min(10, Number(fadeOut) || 0));
  if (fi > 0) s += `,afade=t=in:st=${Math.max(0, startSec).toFixed(3)}:d=${fi}`;
  if (fo > 0) s += `,afade=t=out:st=${Math.max(0, TL - fo).toFixed(3)}:d=${fo}`;
  return s;
}

async function buildAudioMix(project) {
  const pdir = projectDir(project.id);
  const timeline = buildTimeline(project);
  const TL = timeline.duration;
  const audioRoot = path.join(pdir, "audio");
  const stemsDir = path.join(audioRoot, "stems");
  await fsp.mkdir(stemsDir, { recursive: true });
  const itemByShot = new Map(timeline.items.map((it) => [it.shotId, it]));
  const state = getAudioState(project);
  const stems = [];
  const activeTracks = [];

  for (const t of state.sourceTracks) {
    if (!t.enabled) continue;
    const it = itemByShot.get(t.shotId);
    if (!it) continue;
    const stemRel = `audio/stems/${t.id}.wav`;
    const vol = t.volume;
    const delayMs = Math.round(it.timelineStart * 1000);
    const af = `volume=${vol}${delayMs > 0 ? `,adelay=${delayMs}:all=1` : ""}${audioFadeFilter(t.fadeIn, t.fadeOut, it.timelineStart, TL)},apad,atrim=0:${TL}`;
    await runFfmpegOrThrow(
      ["-ss", String(it.start), "-t", String(it.duration), "-i", it.sourceAbs, "-af", af, "-ac", "2", "-ar", "48000", "-t", String(TL), stemRel],
      { cwd: pdir, timeoutMs: Math.max(60000, Math.ceil(TL * 4000)), label: `原声音轨 ${t.name}` },
    );
    const meta = { trackId: t.id, kind: "source", label: t.name, file: stemRel, timelineStart: it.timelineStart };
    stems.push(meta);
    activeTracks.push({ ...t, file: stemRel });
  }

  for (const t of state.userTracks) {
    if (!t.enabled) continue;
    let abs;
    try {
      abs = safeProjectPath(project.id, t.file);
    } catch {
      throw httpError(422, `音频轨「${t.name}」路径无效，请移除后重新导入`);
    }
    if (!fs.existsSync(abs)) {
      throw httpError(422, `音频轨「${t.name}」的文件不存在，请移除后重新导入`);
    }
    const stemRel = `audio/stems/${t.id}.wav`;
    const vol = t.volume;
    const delayMs = Math.round(t.offset * 1000);
    const af = `volume=${vol}${delayMs > 0 ? `,adelay=${delayMs}:all=1` : ""}${audioFadeFilter(t.fadeIn, t.fadeOut, t.offset, TL)},apad,atrim=0:${TL}`;
    const args = [];
    if (t.loop) args.push("-stream_loop", "-1");
    args.push("-i", abs, "-af", af, "-ac", "2", "-ar", "48000", "-t", String(TL), stemRel);
    await runFfmpegOrThrow(args, {
      cwd: pdir,
      timeoutMs: Math.max(60000, Math.ceil(TL * 4000)),
      label: `音频轨「${t.name}」`,
    });
    const meta = { trackId: t.id, kind: "user", label: t.name, file: stemRel, offset: t.offset, loop: t.loop };
    stems.push(meta);
    activeTracks.push({ ...t, file: stemRel });
  }

  const mixRel = "audio/mix.wav";
  if (!stems.length) {
    await runFfmpegOrThrow(
      ["-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-t", String(TL), "-c:a", "pcm_s16le", mixRel],
      { cwd: pdir, timeoutMs: 60000, label: "生成静音轨" },
    );
  } else if (stems.length === 1) {
    await runFfmpegOrThrow(
      ["-i", stems[0].file, "-af", "alimiter=limit=0.95", "-c:a", "pcm_s16le", mixRel],
      { cwd: pdir, timeoutMs: Math.max(60000, Math.ceil(TL * 4000)), label: "混音" },
    );
  } else {
    const inputs = stems.flatMap((s) => ["-i", s.file]);
    const fc = `${stems.map((_, i) => `[${i}:a]`).join("")}amix=inputs=${stems.length}:normalize=0:duration=longest,alimiter=limit=0.95[out]`;
    await runFfmpegOrThrow(
      [...inputs, "-filter_complex", fc, "-map", "[out]", "-c:a", "pcm_s16le", mixRel],
      { cwd: pdir, timeoutMs: Math.max(90000, Math.ceil(TL * 6000)), label: "混音" },
    );
  }

  const createdAt = new Date().toISOString();
  const manifest = {
    generatedAt: createdAt,
    timelineDurationSeconds: TL,
    bgmEnabled: state.bgmEnabled,
    tracks: [
      ...state.sourceTracks.map((t) => ({
        id: t.id,
        kind: "source",
        name: t.name,
        enabled: t.enabled,
        volume: t.volume,
        timelineStart: t.timelineStart,
        duration: t.duration,
      })),
      ...state.userTracks.map((t) => ({
        id: t.id,
        kind: "user",
        name: t.name,
        enabled: t.enabled,
        volume: t.volume,
        offset: t.offset,
        loop: t.loop,
        duration: t.duration || null,
      })),
    ],
    activeStems: stems,
    mix: { file: mixRel, trackCount: stems.length, durationSeconds: TL },
  };
  const manifestRel = "audio/tracks.json";
  await fsp.writeFile(path.join(pdir, manifestRel), JSON.stringify(manifest, null, 2) + "\n", "utf8");

  return {
    mix: {
      file: mixRel,
      createdAt,
      durationSeconds: TL,
      trackCount: stems.length,
      activeTracks: stems.map((s) => s.label),
    },
    stems,
    tracksManifest: manifestRel,
  };
}

async function saveAudioMixState(projectId, mixResult) {
  let updated = null;
  await enqueueWrite(projectId, async () => {
    const cur = await readProject(projectId);
    if (!cur) return;
    cur.audio = cur.audio && typeof cur.audio === "object" ? cur.audio : { bgmEnabled: false, tracks: [] };
    cur.audio.mix = mixResult.mix;
    cur.audio.stems = mixResult.stems;
    cur.audio.tracksManifest = mixResult.tracksManifest;
    cur.audio.bgmEnabled = (cur.audio.tracks || []).some((t) => t && t.kind === "user" && t.enabled !== false);
    cur.updatedAt = new Date().toISOString();
    await writeProjectAtomic(cur);
    updated = cur;
  });
  return updated;
}

async function handleAudioUpload(req, res, projectId, rawFilename) {
  const project = await readProject(projectId);
  if (!project) return sendError(res, 404, "项目不存在"), true;
  const filename = sanitizeFilename(rawFilename);
  if (!filename) return sendError(res, 400, "缺少有效的文件名"), true;
  const ext = path.extname(filename).toLowerCase();
  if (!AUDIO_EXTS.has(ext)) {
    return (
      sendError(res, 415, `不支持的音频格式：${ext || "无扩展名"}（支持 WAV / MP3 / M4A / AAC / OGG / FLAC）`),
      true
    );
  }
  const contentLength = Number(req.headers["content-length"] || 0);
  if (contentLength > MAX_UPLOAD_BYTES) {
    req.resume();
    return sendError(res, 413, `文件超过上限 ${MAX_UPLOAD_MB} MB`), true;
  }
  const inboxDir = path.join(projectDir(projectId), ".inbox");
  await fsp.mkdir(inboxDir, { recursive: true });
  const tmpPath = path.join(inboxDir, `au_${Date.now()}_${crypto.randomBytes(4).toString("hex")}.part`);
  let size = 0;
  const ws = fs.createWriteStream(tmpPath);
  let wsError = null;
  ws.on("error", (err) => {
    wsError = err;
  });
  try {
    for await (const chunk of req) {
      size += chunk.length;
      if (size > MAX_UPLOAD_BYTES) throw httpError(413, `文件超过上限 ${MAX_UPLOAD_MB} MB`);
      if (!ws.write(chunk)) await once(ws, "drain");
      if (wsError) throw wsError;
    }
    await new Promise((resolve, reject) => ws.end((err) => (err ? reject(err) : resolve())));
  } catch (err) {
    ws.destroy();
    await fsp.rm(tmpPath, { force: true }).catch(() => {});
    throw err;
  }
  if (size === 0) {
    await fsp.rm(tmpPath, { force: true }).catch(() => {});
    return sendError(res, 400, "文件为空（0 字节）"), true;
  }
  let audioInfo;
  try {
    const probe = await runProcess(
      "ffprobe",
      ["-v", "error", "-print_format", "json", "-show_format", "-show_streams", tmpPath],
      { timeoutMs: 30000 },
    );
    if (probe.code !== 0) throw httpError(422, "音频解析失败：文件可能已损坏或不是有效的音频文件");
    let data;
    try {
      data = JSON.parse(probe.stdout);
    } catch {
      throw httpError(422, "音频解析失败：ffprobe 未返回有效结果");
    }
    const streams = Array.isArray(data.streams) ? data.streams : [];
    const as = streams.find((s) => s.codec_type === "audio");
    if (!as) throw httpError(422, "音频解析失败：文件中没有找到音频轨道");
    const duration = toPositiveNumber(data.format?.duration) ?? toPositiveNumber(as.duration);
    audioInfo = {
      codec: as.codec_name || "",
      sampleRate: Number(as.sample_rate) || null,
      channels: Number(as.channels) || null,
      duration: duration ? round3(duration) : null,
    };
  } catch (err) {
    await fsp.rm(tmpPath, { force: true }).catch(() => {});
    throw err;
  }
  const trackId = `t_${crypto.randomBytes(4).toString("hex")}`;
  const srcDir = path.join(projectDir(projectId), "audio", "sources");
  await fsp.mkdir(srcDir, { recursive: true });
  const rel = `audio/sources/${trackId}${ext}`;
  const abs = path.join(srcDir, `${trackId}${ext}`);
  try {
    await fsp.rename(tmpPath, abs);
  } catch {
    await fsp.copyFile(tmpPath, abs);
    await fsp.rm(tmpPath, { force: true }).catch(() => {});
  }
  const now = new Date().toISOString();
  const track = {
    id: trackId,
    kind: "user",
    name: filename,
    file: rel,
    enabled: true,
    volume: 1,
    offset: 0,
    loop: false,
    duration: audioInfo.duration,
    codec: audioInfo.codec,
    sampleRate: audioInfo.sampleRate,
    channels: audioInfo.channels,
    size,
    createdAt: now,
  };
  let updated = null;
  await enqueueWrite(projectId, async () => {
    const cur = await readProject(projectId);
    if (!cur) throw httpError(404, "项目不存在");
    cur.audio = cur.audio && typeof cur.audio === "object" ? cur.audio : { bgmEnabled: false, tracks: [] };
    if (!Array.isArray(cur.audio.tracks)) cur.audio.tracks = [];
    cur.audio.tracks.push(track);
    cur.audio.bgmEnabled = cur.audio.tracks.some((t) => t && t.kind === "user" && t.enabled !== false);
    cur.updatedAt = now;
    await writeProjectAtomic(cur);
    updated = cur;
  });
  log("添加音频轨", filename, trackId, `${size}B`);
  sendJson(res, 201, { track, project: updated, audio: getAudioState(updated) });
  return true;
}

async function updateProductionJob(projectId, jobId, mutator) {
  let updated = null;
  await enqueueWrite(projectId, async () => {
    const cur = await readProject(projectId);
    if (!cur) return;
    if (!cur.production || typeof cur.production !== "object") cur.production = { jobs: [], outputs: [] };
    if (!Array.isArray(cur.production.jobs)) cur.production.jobs = [];
    const job = cur.production.jobs.find((j) => j.id === jobId);
    if (!job) return;
    mutator(job, cur);
    cur.updatedAt = new Date().toISOString();
    await writeProjectAtomic(cur);
    updated = cur;
  });
  return updated;
}

async function runProductionJob(projectId, jobId) {
  const setStep = (key, status, detail) =>
    updateProductionJob(projectId, jobId, (job) => {
      const st = (job.steps || []).find((s) => s.key === key);
      if (st) {
        st.status = status;
        if (detail !== undefined) st.detail = detail;
      }
    });
  try {
    const snapshot = await readProject(projectId);
    if (!snapshot) throw new Error("项目不存在");
    const jobRef = (snapshot.production?.jobs || []).find((j) => j.id === jobId);
    if (!jobRef) throw new Error("任务不存在");
    const opts = { ...(jobRef.options || {}) };
    const target = { ...(jobRef.target || getTargetFormat(snapshot)) };
    const pdir = projectDir(projectId);
    const workDir = path.join(pdir, "production", "work");
    await fsp.mkdir(workDir, { recursive: true });

    await setStep("prepare", "running", "校验分镜与素材");
    const timeline = buildTimeline(snapshot);
    await setStep(
      "prepare",
      "done",
      `${timeline.items.length} 个镜头 · 时间线 ${timeline.duration.toFixed(2)}s · 目标 ${target.width}x${target.height}@${target.fps}fps`,
    );

    await setStep("base", "running", `准备裁剪 0/${timeline.items.length} 个镜头`);
    const base = await buildBaseVideo(snapshot, timeline, target, pdir, workDir, async (cur, total, it) => {
      await setStep("base", "running", `裁剪镜头 ${cur}/${total} · ${it.asset.filename}`);
    });
    let currentRel = "production/work/base.mp4";
    await setStep(
      "base",
      "done",
      `已裁剪并拼接 ${timeline.items.length} 个镜头（${target.width}x${target.height} · ${target.fps}fps）· ${(base.size / 1024 / 1024).toFixed(2)} MB`,
    );

    const subItems = timeline.items.filter((it) => it.subtitle);
    const srtRel = "production/work/subtitle.srt";
    const assRel = "production/work/subtitle.ass";
    let burned = false;
    if (subItems.length) {
      await setStep("subtitles", "running", `写入 ${subItems.length} 条字幕（SRT + ASS）`);
      await fsp.writeFile(path.join(pdir, srtRel), buildSrt(subItems), "utf8");
      await fsp.writeFile(path.join(pdir, assRel), buildAss(subItems, target), "utf8");
      if (opts.burnSubtitles) {
        await setStep("subtitles", "running", `烧录 ${subItems.length} 条字幕到画面`);
        await runFfmpegOrThrow(
          [
            "-i",
            currentRel,
            "-vf",
            `ass=${assRel}`,
            "-c:v",
            "libx264",
            "-preset",
            "veryfast",
            "-crf",
            "20",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "copy",
            "-movflags",
            "+faststart",
            "production/work/subtitled.mp4",
          ],
          { cwd: pdir, timeoutMs: 300000, label: "烧录字幕" },
        );
        currentRel = "production/work/subtitled.mp4";
        burned = true;
        await setStep("subtitles", "done", `已烧录 ${subItems.length} 条字幕，并导出 subtitle.srt / subtitle.ass`);
      } else {
        await setStep("subtitles", "done", `已导出 ${subItems.length} 条字幕（SRT/ASS），未烧录到画面`);
      }
    } else {
      await fsp.rm(path.join(pdir, srtRel), { force: true }).catch(() => {});
      await fsp.rm(path.join(pdir, assRel), { force: true }).catch(() => {});
      await setStep("subtitles", "skipped", "分镜中没有字幕文本，跳过烧录");
    }

    let animInfo = null;
    if (opts.overlayAnimation && opts.animationId) {
      await setStep("animation", "running", `准备动画组合 ${opts.animationId}`);
      const seq = await ensureMotionSequence(snapshot, opts.animationId, async (msg) => {
        await setStep("animation", "running", msg);
      });
      const opacity = Math.min(1, Math.max(0.05, Number(opts.animationOpacity) || 1));
      await setStep("animation", "running", `叠加动画到画面（不透明度 ${Math.round(opacity * 100)}%）`);
      await overlayAnimation(projectId, currentRel, "production/work/animated.mp4", seq, opacity, target, timeline.duration);
      currentRel = "production/work/animated.mp4";
      animInfo = {
        id: seq.comp.id,
        title: seq.comp.title,
        frames: seq.comp.durationInFrames,
        fps: seq.comp.fps,
        opacity,
      };
      await setStep(
        "animation",
        "done",
        `动画「${seq.comp.title}」${seq.comp.durationInFrames} 帧已渲染并叠加（不透明度 ${Math.round(opacity * 100)}%）${seq.cached ? " · 复用已缓存帧序列" : ""}`,
      );
    } else {
      await setStep("animation", "skipped", opts.overlayAnimation ? "未选择动画组合" : "未启用动画叠加");
    }

    await setStep("audio", "running", "渲染各音轨独立 WAV 并混音");
    const mixResult = await buildAudioMix(snapshot);
    await saveAudioMixState(projectId, mixResult);
    await setStep(
      "audio",
      "done",
      mixResult.mix.trackCount
        ? `混音完成 · ${mixResult.mix.trackCount} 条启用音轨 · 时长 ${mixResult.mix.durationSeconds.toFixed(2)}s · 独立音轨 ${mixResult.stems.length} 条`
        : `无启用音轨，已生成 ${mixResult.mix.durationSeconds.toFixed(2)}s 静音轨`,
    );

    await setStep("mux", "running", "合成最终视频（视频流 + 混音音轨）");
    await runFfmpegOrThrow(
      [
        "-i",
        currentRel,
        "-i",
        "audio/mix.wav",
        "-map",
        "0:v:0",
        "-map",
        "1:a:0",
        "-c:v",
        "copy",
        "-c:a",
        "aac",
        "-b:a",
        "192k",
        "-ar",
        "48000",
        "-ac",
        "2",
        "-shortest",
        "-movflags",
        "+faststart",
        "production/work/final.mp4",
      ],
      { cwd: pdir, timeoutMs: 180000, label: "合成最终视频" },
    );
    const finalAbs = path.join(pdir, "production", "work", "final.mp4");
    const fst = await fsp.stat(finalAbs);
    const runRelDir = `production/runs/${jobId}`;
    const archiveAbsDir = path.join(pdir, "production", "runs", jobId);
    await fsp.mkdir(archiveAbsDir, { recursive: true });
    await fsp.copyFile(finalAbs, path.join(archiveAbsDir, "final.mp4"));
    const outputs = {
      base: "production/work/base.mp4",
      subtitled: burned ? "production/work/subtitled.mp4" : null,
      animated: animInfo ? "production/work/animated.mp4" : null,
      final: "production/work/final.mp4",
      archive: `${runRelDir}/final.mp4`,
      audioMix: mixResult.mix.file,
      subtitleSrt: subItems.length ? srtRel : null,
      subtitleAss: subItems.length ? assRel : null,
      subtitlesBurned: burned,
      subtitleCount: subItems.length,
      animation: animInfo,
      durationSeconds: timeline.duration,
      width: target.width,
      height: target.height,
      fps: target.fps,
      size: fst.size,
    };
    const finishedAt = new Date().toISOString();
    await updateProductionJob(projectId, jobId, (job, cur) => {
      job.outputs = outputs;
      job.finishedAt = finishedAt;
      job.status = "done";
      const muxStep = (job.steps || []).find((s) => s.key === "mux");
      if (muxStep) {
        muxStep.status = "done";
        muxStep.detail = `最终视频已合成 · ${(fst.size / 1024 / 1024).toFixed(2)} MB · 已归档 ${runRelDir}/final.mp4`;
      }
      cur.production.latest = { ...outputs, jobId, updatedAt: finishedAt };
      cur.production.options = opts;
      cur.production.outputs = Array.isArray(cur.production.outputs) ? cur.production.outputs : [];
      cur.production.outputs.push({
        jobId,
        createdAt: finishedAt,
        final: outputs.archive,
        durationSeconds: timeline.duration,
        width: target.width,
        height: target.height,
        fps: target.fps,
        size: fst.size,
        options: opts,
      });
      if (cur.production.outputs.length > 30) cur.production.outputs = cur.production.outputs.slice(-30);
    });
    await fsp.writeFile(
      path.join(archiveAbsDir, "run.json"),
      JSON.stringify(
        {
          jobId,
          finishedAt,
          options: opts,
          target,
          timeline: {
            shotCount: timeline.items.length,
            durationSeconds: timeline.duration,
            shots: timeline.items.map((it, i) => ({
              index: i + 1,
              shotId: it.shotId,
              file: it.asset.filename,
              kind: it.kind,
              start: it.start,
              end: it.end,
              timelineStart: it.timelineStart,
              subtitle: it.subtitle,
            })),
          },
          outputs,
        },
        null,
        2,
      ) + "\n",
      "utf8",
    );
    log(
      "制作任务完成",
      projectId,
      jobId,
      `${timeline.duration.toFixed(2)}s`,
      `${(fst.size / 1024 / 1024).toFixed(2)}MB`,
    );
  } catch (err) {
    const msg = err?.message || String(err);
    log("制作任务失败", projectId, jobId, msg);
    await updateProductionJob(projectId, jobId, (job) => {
      job.status = "error";
      job.error = msg;
      job.finishedAt = new Date().toISOString();
      for (const st of job.steps || []) {
        if (st.status === "running") {
          st.status = "error";
          st.detail = msg;
        }
      }
    }).catch(() => {});
  }
}

async function startProductionRenderTask(project, rawOptions = {}) {
  const id = project.id;
  if (activeProdJobs.has(id)) throw httpError(409, "已有制作任务正在进行，请等待完成");
  const o = rawOptions && typeof rawOptions === "object" ? rawOptions : {};
  const timeline = buildTimeline(project);
  const options = {
    burnSubtitles: o.burnSubtitles !== false,
    overlayAnimation: Boolean(o.overlayAnimation),
    animationId: o.overlayAnimation ? String(o.animationId || project.motion?.selectedId || "") : null,
    animationOpacity: Math.min(1, Math.max(0.05, Number(o.animationOpacity) || 1)),
  };
  if (options.overlayAnimation) {
    if (!options.animationId) {
      throw httpError(422, "已勾选动画合成，但还没有选择动画组合，请先在「动画制作」中选择");
    }
    const catalog = await getMotionCatalog();
    const comp = [...(catalog.existing || []), ...(catalog.generated || [])].find((c) => c.id === options.animationId);
    if (!comp) throw httpError(422, `动画组合不存在：${options.animationId}`);
  }
  if (activeProdJobs.has(id)) throw httpError(409, "已有制作任务正在进行，请等待完成");
  const target = getTargetFormat(project);
  const jobId = `job_${Date.now().toString(36)}_${crypto.randomBytes(2).toString("hex")}`;
  const now = new Date().toISOString();
  const job = {
    id: jobId,
    kind: "production",
    status: "running",
    createdAt: now,
    startedAt: now,
    finishedAt: null,
    options,
    target,
    steps: [
      { key: "prepare", label: "准备时间线与素材", status: "pending", detail: "" },
      { key: "base", label: "素材裁剪 / 拼接 / 比例与帧率统一", status: "pending", detail: "" },
      { key: "subtitles", label: "字幕处理（SRT/ASS 与烧录）", status: "pending", detail: "" },
      { key: "animation", label: "Remotion 动画渲染与合成", status: "pending", detail: "" },
      { key: "audio", label: "音频混音与独立音轨导出", status: "pending", detail: "" },
      { key: "mux", label: "合成最终视频", status: "pending", detail: "" },
    ],
    outputs: null,
    error: null,
  };
  activeProdJobs.add(id);
  let updated = null;
  try {
    await enqueueWrite(id, async () => {
      const cur = await readProject(id);
      if (!cur) throw httpError(404, "项目不存在");
      if (!cur.production || typeof cur.production !== "object") cur.production = { jobs: [], outputs: [] };
      if (!Array.isArray(cur.production.jobs)) cur.production.jobs = [];
      cur.production.jobs.push(job);
      if (cur.production.jobs.length > 30) cur.production.jobs = cur.production.jobs.slice(-30);
      cur.production.options = options;
      cur.updatedAt = now;
      await writeProjectAtomic(cur);
      updated = cur;
    });
  } catch (err) {
    activeProdJobs.delete(id);
    throw err;
  }
  runProductionJob(id, jobId)
    .catch((err) => log("制作任务异常", id, jobId, err?.message || String(err)))
    .finally(() => activeProdJobs.delete(id));
  log(
    "开始制作任务",
    id,
    jobId,
    `镜头 ${timeline.items.length}`,
    `${target.width}x${target.height}@${target.fps}`,
    `字幕烧录=${options.burnSubtitles}`,
    `动画=${options.overlayAnimation ? options.animationId : "关"}`,
  );
  return { job, production: updated.production };
}

/* ---------------- 第七阶段：最终交付区 ---------------- */

async function getPathStats(absPath) {
  let st;
  try {
    st = await fsp.stat(absPath);
  } catch {
    return { exists: false, fileCount: 0, size: 0 };
  }
  if (st.isFile()) return { exists: true, fileCount: 1, size: st.size };
  let fileCount = 0;
  let size = 0;
  const stack = [absPath];
  while (stack.length) {
    const dir = stack.pop();
    let entries;
    try {
      entries = await fsp.readdir(dir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const e of entries) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) stack.push(p);
      else if (e.isFile()) {
        try {
          const s = await fsp.stat(p);
          fileCount += 1;
          size += s.size;
        } catch {}
      }
    }
  }
  return { exists: true, fileCount, size };
}

async function listDeliverFiles(projectId) {
  const pdir = projectDir(projectId);
  const deliverRoot = path.join(pdir, "deliver");
  if (!fs.existsSync(deliverRoot)) return [];
  const out = [];
  const walk = async (dir, relPrefix) => {
    let entries;
    try {
      entries = await fsp.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const abs = path.join(dir, e.name);
      const rel = relPrefix ? `${relPrefix}/${e.name}` : e.name;
      if (e.isDirectory()) await walk(abs, rel);
      else if (e.isFile()) {
        try {
          const s = await fsp.stat(abs);
          out.push({ name: rel, file: `deliver/${rel}`, size: s.size, mtime: s.mtime.toISOString() });
        } catch {}
      }
    }
  };
  await walk(deliverRoot, "");
  out.sort((a, b) => {
    const order = (n) => (n === "final.mp4" ? 0 : n.startsWith("subtitle") ? 1 : n === "audio_mix.wav" ? 2 : n.startsWith("stems/") ? 3 : n === "tracks.json" ? 4 : n === "project.json" ? 5 : n === "delivery-manifest.json" ? 6 : 7);
    return order(a.name) - order(b.name) || a.name.localeCompare(b.name);
  });
  return out;
}

async function getDeliveryInfo(project) {
  const pid = project.id;
  const pdir = projectDir(pid);
  const defs = [
    { key: "project", label: "project.json（完整项目数据）", rel: "project.json" },
    { key: "sources", label: "sources/（原始素材只读副本）", rel: "sources" },
    { key: "thumbs", label: "thumbs/（素材缩略图缓存）", rel: "thumbs" },
    { key: "previews", label: "previews/（图片预览缓存）", rel: "previews" },
    { key: "analysis", label: "analysis/（视频分析抽帧）", rel: "analysis" },
    { key: "audio", label: "audio/（导入音频、混音、独立音轨）", rel: "audio" },
    { key: "production", label: "production/（中间产物、动画帧缓存、历史归档）", rel: "production" },
    { key: "deliver", label: "deliver/（交付输出文件夹）", rel: "deliver" },
  ];
  const items = [];
  let totalSize = 0;
  for (const d of defs) {
    const abs = path.join(pdir, d.rel);
    const stats = await getPathStats(abs);
    if (stats.fileCount) totalSize += stats.size;
    items.push({ ...d, ...stats });
  }
  return {
    delivery: project.delivery || { finalVideo: null, renders: [], history: [] },
    latest: project.production?.latest || null,
    options: project.production?.options || null,
    projectFiles: { items, totalSize },
    deliverFiles: await listDeliverFiles(pid),
  };
}

function buildDeliveryReadme(project, finalVideo, copiedFiles) {
  const lines = [
    "AI 视频制作工作台 · 交付说明",
    "========================================",
    `项目名称：${project.name}`,
    `项目 ID：${project.id}`,
    `交付时间：${fmtLocal(finalVideo.createdAt)}`,
    `来源渲染任务：${finalVideo.sourceJobId || "—"}`,
    "",
    "【成片参数】",
    `- 文件：final.mp4`,
    `- 分辨率：${finalVideo.width || "—"} × ${finalVideo.height || "—"} @ ${finalVideo.fps || "—"}fps`,
    `- 时长：${finalVideo.durationSeconds !== null && finalVideo.durationSeconds !== undefined ? Number(finalVideo.durationSeconds).toFixed(2) + " 秒" : "—"}`,
    `- 大小：${((finalVideo.size || 0) / 1024 / 1024).toFixed(2)} MB`,
    `- 字幕：${finalVideo.subtitleCount ? `${finalVideo.subtitleCount} 条${finalVideo.subtitlesBurned ? "（已烧录到画面）" : "（仅导出，未烧录）"}` : "无"}`,
    `- 动画叠加：${finalVideo.animation ? `${finalVideo.animation.title} · ${finalVideo.animation.frames} 帧 · 不透明度 ${Math.round((finalVideo.animation.opacity || 1) * 100)}%` : "未叠加"}`,
    `- 音频：混音 audio_mix.wav${finalVideo.stems?.length ? ` · 独立音轨 ${finalVideo.stems.length} 条（stems/，可直接导入剪映调整）` : " · 无手动/启用音轨"}`,
    "",
    "【交付文件清单】",
    ...copiedFiles.map((f) => {
      if (f.size !== null && f.size !== undefined && Number.isFinite(Number(f.size))) {
        return `- ${f.name}（${(Number(f.size) / 1024).toFixed(1)} KB）`;
      }
      if (f.name.endsWith("交付说明.txt")) return `- ${f.name}（本文件）`;
      return `- ${f.name}`;
    }),
    "",
    "【保留说明】",
    "- 原始素材只读使用，未被修改、移动或覆盖。",
    `- 完整项目文件仍保留在 projects\\${project.id}\\ 目录下（project.json、sources、thumbs、previews、analysis、audio、production、deliver）。`,
    "- 每次制作渲染的成片归档保留在 production/runs/<任务ID>/final.mp4，可随时回到工作台修改分镜、动画、音频后重新渲染。",
    "- 本文件由工作台根据真实项目数据自动生成。",
  ];
  return "﻿" + lines.join("\r\n") + "\r\n";
}

async function handleDeliveryPublish(req, res, projectId) {
  await readJsonBody(req).catch(() => ({}));
  let updated = null;
  let manifestOut = null;
  await enqueueWrite(projectId, async () => {
    const cur = await readProject(projectId);
    if (!cur) throw httpError(404, "项目不存在");
    const latest = cur.production?.latest;
    if (!latest) throw httpError(422, "还没有可交付的成片：请先在「视频制作」完成一次渲染，或在交付页点击「重新渲染成片」");
    const pdir = projectDir(projectId);
    const deliverDir = path.join(pdir, "deliver");
    await fsp.mkdir(deliverDir, { recursive: true });
    const copied = [];
    const copyArtifact = async (srcRel, destName, required = false) => {
      if (!srcRel) {
        if (required) throw httpError(422, "缺少要交付的成片文件路径");
        return null;
      }
      let srcAbs;
      try {
        srcAbs = safeProjectPath(projectId, srcRel);
      } catch {
        if (required) throw httpError(422, `交付源文件路径异常：${srcRel}`);
        return null;
      }
      if (!fs.existsSync(srcAbs)) {
        if (required) throw httpError(422, `成片文件不存在：${srcRel}，请重新渲染`);
        return null;
      }
      const destAbs = path.join(deliverDir, destName);
      await fsp.mkdir(path.dirname(destAbs), { recursive: true });
      await fsp.copyFile(srcAbs, destAbs);
      const st = await fsp.stat(destAbs);
      copied.push({ name: `deliver/${destName}`, size: st.size, from: srcRel });
      return { file: `deliver/${destName}`, size: st.size };
    };
    const finalInfo = await copyArtifact(latest.final || "production/work/final.mp4", "final.mp4", true);
    const subtitleSrt = latest.subtitleSrt ? await copyArtifact(latest.subtitleSrt, "subtitle.srt") : null;
    const subtitleAss = latest.subtitleAss ? await copyArtifact(latest.subtitleAss, "subtitle.ass") : null;
    const audioMix = latest.audioMix ? await copyArtifact(latest.audioMix, "audio_mix.wav") : null;
    const stemsSrc = Array.isArray(cur.audio?.stems) ? cur.audio.stems : [];
    const copiedStems = [];
    for (const s of stemsSrc) {
      if (!s || typeof s.file !== "string") continue;
      const destName = `stems/${path.basename(s.file)}`;
      const r = await copyArtifact(s.file, destName);
      if (r) copiedStems.push({ file: r.file, size: r.size, label: s.label || path.basename(s.file), trackId: s.trackId || null, kind: s.kind || null });
    }
    const tracksJson = cur.audio?.tracksManifest ? await copyArtifact(cur.audio.tracksManifest, "tracks.json") : null;
    const now = new Date().toISOString();
    const finalVideo = {
      file: finalInfo.file,
      size: finalInfo.size,
      createdAt: now,
      sourceJobId: latest.jobId || null,
      sourceUpdatedAt: latest.updatedAt || null,
      durationSeconds: latest.durationSeconds ?? null,
      width: latest.width ?? null,
      height: latest.height ?? null,
      fps: latest.fps ?? null,
      subtitlesBurned: Boolean(latest.subtitlesBurned),
      subtitleCount: latest.subtitleCount || 0,
      subtitleSrt: subtitleSrt?.file || null,
      subtitleAss: subtitleAss?.file || null,
      animation: latest.animation || null,
      audioMix: audioMix?.file || null,
      audioMixCreatedAt: cur.audio?.mix?.createdAt || null,
      stems: copiedStems,
      tracksManifest: tracksJson?.file || null,
      manifest: "deliver/delivery-manifest.json",
      snapshot: "deliver/project.json",
      readme: "deliver/交付说明.txt",
      archive: latest.archive || null,
    };
    const prev = cur.delivery && typeof cur.delivery === "object" ? cur.delivery : {};
    const prevHistory = Array.isArray(prev.history) ? prev.history : [];
    cur.delivery = {
      ...prev,
      finalVideo,
      manifest: "deliver/delivery-manifest.json",
      readme: "deliver/交付说明.txt",
      renders: Array.isArray(prev.renders) ? prev.renders : [],
      history: [...prevHistory, { deliveredAt: now, sourceJobId: finalVideo.sourceJobId, size: finalInfo.size, file: finalVideo.file }].slice(-20),
    };
    cur.updatedAt = now;
    const snapshotJson = JSON.stringify(cur, null, 2) + "\n";
    const snapshotSize = Buffer.byteLength(snapshotJson, "utf8");
    const manifest = {
      schemaVersion: 1,
      projectId,
      projectName: cur.name,
      deliveredAt: now,
      sourceJobId: finalVideo.sourceJobId,
      finalVideo,
      files: [
        ...copied,
        { name: "deliver/project.json", size: snapshotSize },
        { name: "deliver/delivery-manifest.json" },
        { name: "deliver/交付说明.txt" },
      ],
      note: "原始素材只读；完整项目文件保留在 projects/<projectId>/ 目录；历史渲染成片归档于 production/runs/<jobId>/。",
    };
    const manifestJson = JSON.stringify(manifest, null, 2) + "\n";
    const manifestSize = Buffer.byteLength(manifestJson, "utf8");
    const readmeFiles = [
      ...copied,
      { name: "deliver/project.json", size: snapshotSize },
      { name: "deliver/delivery-manifest.json", size: manifestSize },
      { name: "deliver/交付说明.txt", size: null },
    ];
    await fsp.writeFile(path.join(deliverDir, "delivery-manifest.json"), manifestJson, "utf8");
    await fsp.writeFile(path.join(deliverDir, "交付说明.txt"), buildDeliveryReadme(cur, finalVideo, readmeFiles), "utf8");
    await writeProjectAtomic(cur);
    await fsp.writeFile(path.join(deliverDir, "project.json"), snapshotJson, "utf8");
    updated = cur;
    manifestOut = manifest;
  });
  log("交付成片", projectId, manifestOut?.sourceJobId || "—", `${(manifestOut?.finalVideo?.size / 1024 / 1024 || 0).toFixed(2)}MB`, `${manifestOut?.files?.length || 0} 个文件`);
  sendJson(res, 200, { project: updated, delivery: updated.delivery, manifest: manifestOut });
}

async function handleDeliveryOpen(req, res, projectId) {
  const body = await readJsonBody(req).catch(() => ({}));
  const rawTarget = body.target === undefined || body.target === null ? "deliver" : body.target;
  if (rawTarget !== "deliver" && rawTarget !== "project") return sendError(res, 400, "target 仅支持 deliver / project");
  const target = rawTarget;
  const project = await readProject(projectId);
  if (!project) return sendError(res, 404, "项目不存在");
  const abs = target === "project" ? projectDir(projectId) : path.join(projectDir(projectId), "deliver");
  if (!fs.existsSync(abs)) {
    return sendError(res, 422, target === "deliver" ? "deliver 文件夹还不存在，请先交付当前成片" : "项目文件夹不存在");
  }
  let child;
  try {
    if (process.platform === "win32") {
      child = spawn("explorer.exe", [abs], { detached: true, stdio: "ignore", windowsHide: false });
    } else if (process.platform === "darwin") {
      child = spawn("open", [abs], { detached: true, stdio: "ignore" });
    } else {
      child = spawn("xdg-open", [abs], { detached: true, stdio: "ignore" });
    }
    child.on("error", () => {});
    child.unref();
  } catch (err) {
    return sendError(res, 500, `无法打开文件夹：${err.message}`);
  }
  log("打开输出文件夹", projectId, target, abs);
  sendJson(res, 200, { ok: true, target, path: abs });
}

async function markInterruptedProductionJobs() {
  let entries = [];
  try {
    entries = await fsp.readdir(PROJECTS_DIR, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (!entry.isDirectory() || !ID_RE.test(entry.name)) continue;
    try {
      const p = await readProject(entry.name);
      if (!p) continue;
      const jobs = p.production?.jobs || [];
      let changed = false;
      for (const j of jobs) {
        if (j && j.status === "running") {
          j.status = "error";
          j.error = "服务重启导致任务中断，请重新开始渲染";
          j.finishedAt = new Date().toISOString();
          for (const st of j.steps || []) {
            if (st.status === "running") {
              st.status = "error";
              st.detail = "服务重启中断";
            }
          }
          changed = true;
        }
      }
      if (changed) {
        p.updatedAt = new Date().toISOString();
        await writeProjectAtomic(p);
      }
    } catch {}
  }
}

function getMeta() {
  let remotionVersion = null;
  try {
    const pkg = JSON.parse(
      fs.readFileSync(path.join(MOTION_DIR, "node_modules", "remotion", "package.json"), "utf8"),
    );
    remotionVersion = pkg.version;
  } catch {}
  return {
    app: "AI 视频制作工作台",
    version: VERSION,
    stages: STAGES,
    paths: { workbench: __dirname, projects: PROJECTS_DIR, motion: MOTION_DIR },
    remotion: { present: fs.existsSync(MOTION_DIR), version: remotionVersion },
    limits: { maxUploadMB: MAX_UPLOAD_MB },
    vision: {
      configured: Boolean(ENV.VISION_API_KEY && ENV.VISION_API_BASE && ENV.VISION_MODEL),
      provider: "阿里云百炼（按量付费）",
      model: ENV.VISION_MODEL || null,
    },
  };
}

/* ---------- 第八阶段：宣传片工坊 / 系统状态 ---------- */
const PROMO_FILE_EXTS = new Set([
  ".mp4", ".webm", ".wav", ".mp3", ".m4a", ".aac", ".ogg",
  ".jpg", ".jpeg", ".png", ".webp", ".json", ".srt", ".ass", ".md", ".txt", ".vtt",
]);
const PROMO_VIDEO_MIME = { ".mp4": "video/mp4", ".webm": "video/webm" };
let systemStatusCache = null;

function promoDirOf(id) {
  const d = projectDir(id);
  return d ? path.join(d, "promo") : null;
}

function promoJsonPath(id) {
  return path.join(promoDirOf(id), "promo.json");
}

async function readPromoJson(id) {
  try {
    return JSON.parse(await fsp.readFile(promoJsonPath(id), "utf8"));
  } catch {
    return null;
  }
}

async function writePromoJson(id, data) {
  const file = promoJsonPath(id);
  await fsp.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${crypto.randomBytes(3).toString("hex")}.tmp`;
  await fsp.writeFile(tmp, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  await fsp.rename(tmp, file);
}

async function readPromoJobs(id) {
  try {
    const raw = JSON.parse(await fsp.readFile(path.join(promoDirOf(id), "jobs.json"), "utf8"));
    return Array.isArray(raw) ? raw : Array.isArray(raw?.jobs) ? raw.jobs : [];
  } catch {
    return [];
  }
}

async function writePromoJobs(id, jobs) {
  const file = path.join(promoDirOf(id), "jobs.json");
  await fsp.mkdir(path.dirname(file), { recursive: true });
  await fsp.writeFile(file, `${JSON.stringify({ jobs: jobs.slice(-20) }, null, 2)}\n`, "utf8");
}

async function listPromoFiles(baseDir, relPrefix) {
  const out = [];
  let entries = [];
  try {
    entries = await fsp.readdir(baseDir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const ent of entries) {
    if (ent.name.startsWith(".")) continue;
    const abs = path.join(baseDir, ent.name);
    const rel = relPrefix ? `${relPrefix}/${ent.name}` : ent.name;
    if (ent.isDirectory()) {
      out.push(...(await listPromoFiles(abs, rel)));
    } else if (ent.isFile()) {
      try {
        const st = await fsp.stat(abs);
        out.push({ name: ent.name, rel, size: st.size, mtime: st.mtime.toISOString(), mtimeMs: Math.round(st.mtimeMs) });
      } catch {}
    }
  }
  return out;
}

function promoFileUrl(id, rel, mtimeMs) {
  return `/api/projects/${encodeURIComponent(id)}/promo/file?rel=${encodeURIComponent(rel)}${mtimeMs ? `&v=${mtimeMs}` : ""}`;
}

async function getPromoInfo(id) {
  const project = await readProject(id);
  if (!project) return null;
  const dir = promoDirOf(id);
  const promo = await readPromoJson(id);
  const jobs = await readPromoJobs(id);
  const deliver = await listPromoFiles(path.join(dir, "deliver"), "deliver");
  const deliverFiles = deliver
    .filter((f) => f.rel.startsWith("deliver/") && !f.rel.slice("deliver/".length).includes("/"))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((f) => ({ ...f, url: promoFileUrl(id, f.rel, f.mtimeMs) }));
  const allByRel = new Map(deliver.map((f) => [f.rel, f]));
  const videoFile = allByRel.get("deliver/final.mp4") || null;
  const coverFile = allByRel.get("deliver/cover.jpg") || null;
  const stemsRaw = await listPromoFiles(path.join(dir, "stems"), "stems");
  const stems = stemsRaw.map((f) => ({ ...f, url: promoFileUrl(id, f.rel, f.mtimeMs) }));
  const voiceOverrides = promo?.voiceOverrides && typeof promo.voiceOverrides === "object" ? promo.voiceOverrides : {};
  const voiceLines = (Array.isArray(promo?.voiceLines) ? promo.voiceLines : []).map((line) => {
    const voiceFile = allByRel.get(`stems/voice/${line.id}.wav`) || stemsRaw.find((f) => f.rel === `stems/voice/${line.id}.wav`);
    const overrideInfo = voiceOverrides[line.id] || null;
    const overrideRel = `assets/audio/voice_override/${line.id}.wav`;
    return {
      ...line,
      override: Boolean(overrideInfo),
      overrideInfo,
      originalUrl: voiceFile ? promoFileUrl(id, voiceFile.rel, voiceFile.mtimeMs) : null,
      overrideUrl: overrideInfo ? promoFileUrl(id, overrideRel, Date.parse(overrideInfo.savedAt) || 0) : null,
    };
  });
  // 修正 override 文件时间戳（避免 async 复杂化）
  for (const line of voiceLines) {
    if (line.override) {
      try {
        const st = await fsp.stat(path.join(dir, `assets/audio/voice_override/${line.id}.wav`));
        line.overrideUrl = promoFileUrl(id, `assets/audio/voice_override/${line.id}.wav`, Math.round(st.mtimeMs));
      } catch {
        line.override = false;
        line.overrideUrl = null;
      }
    }
  }
  let latestLog = "";
  const lastJob = jobs[jobs.length - 1];
  if (lastJob?.logRel) {
    try {
      const txt = await fsp.readFile(path.join(dir, lastJob.logRel), "utf8");
      latestLog = txt.slice(-4000);
    } catch {}
  }
  return {
    ok: true,
    project: { id: project.id, name: project.name },
    promo,
    jobs,
    running: jobs.some((j) => j.status === "running"),
    latestLog,
    deliverFiles,
    video: videoFile ? { ...videoFile, url: promoFileUrl(id, videoFile.rel, videoFile.mtimeMs) } : null,
    cover: coverFile ? { ...coverFile, url: promoFileUrl(id, coverFile.rel, coverFile.mtimeMs) } : null,
    stems,
    voiceLines,
    paths: { promoDir: dir, deliverDir: path.join(dir, "deliver") },
  };
}

async function readRawRequestBody(req, maxBytes) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > maxBytes) {
      const err = new Error("请求体过大");
      err.statusCode = 413;
      throw err;
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function handlePromoVoiceUpload(req, res, id, lineId) {
  const promo = await readPromoJson(id);
  if (!promo) return sendError(res, 404, "宣传片项目尚未初始化（缺少 promo.json）");
  if (!/^[a-zA-Z0-9_]{2,16}$/.test(lineId || "")) return sendError(res, 400, "lineId 无效");
  const lines = Array.isArray(promo.voiceLines) ? promo.voiceLines : [];
  if (!lines.some((l) => l.id === lineId)) return sendError(res, 404, "口播句子不存在");
  const mime = String(req.headers["content-type"] || "audio/webm").split(";")[0].trim().toLowerCase();
  const extMap = {
    "audio/webm": "webm",
    "audio/ogg": "ogg",
    "audio/mp4": "m4a",
    "audio/mpeg": "mp3",
    "audio/wav": "wav",
    "audio/x-wav": "wav",
    "audio/wave": "wav",
  };
  const ext = extMap[mime] || "webm";
  const buf = await readRawRequestBody(req, 16 * 1024 * 1024);
  if (buf.length < 800) return sendError(res, 400, "录音太短或为空，请重新录制");
  const dir = promoDirOf(id);
  const recDir = path.join(dir, "assets", "audio", "recordings");
  const overrideDir = path.join(dir, "assets", "audio", "voice_override");
  await fsp.mkdir(recDir, { recursive: true });
  await fsp.mkdir(overrideDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[-:.TZ]/g, "").slice(0, 14);
  const rawName = `${lineId}_${stamp}.${ext}`;
  const rawAbs = path.join(recDir, rawName);
  await fsp.writeFile(rawAbs, buf);
  const wavAbs = path.join(overrideDir, `${lineId}.wav`);
  const r = await runProcess(
    "ffmpeg",
    ["-y", "-hide_banner", "-nostdin", "-v", "error", "-i", rawAbs, "-vn", "-af", "highpass=f=70,loudnorm=I=-18:TP=-1.5:LRA=7", "-ar", "48000", "-ac", "2", wavAbs],
    { timeoutMs: 90000 },
  );
  if (r.code !== 0 || !fs.existsSync(wavAbs)) {
    return sendError(res, 422, `录音转码失败：${firstLine(r.stderr) || "FFmpeg 无法解析该录音格式"}`);
  }
  promo.voiceOverrides = promo.voiceOverrides && typeof promo.voiceOverrides === "object" ? promo.voiceOverrides : {};
  promo.voiceOverrides[lineId] = {
    file: `assets/audio/voice_override/${lineId}.wav`,
    original: `assets/audio/recordings/${rawName}`,
    mime,
    savedAt: new Date().toISOString(),
  };
  promo.updatedAt = new Date().toISOString();
  await writePromoJson(id, promo);
  log("保存真人录音", id, lineId, `${(buf.length / 1024).toFixed(1)}KB`);
  sendJson(res, 200, { ok: true, lineId, info: await getPromoInfo(id) });
}

async function handlePromoRenderStart(req, res, id) {
  const project = await readProject(id);
  if (!project) return sendError(res, 404, "项目不存在");
  const dir = promoDirOf(id);
  if (!fs.existsSync(dir)) return sendError(res, 422, "该项目还没有宣传片工作目录（promo/）");
  const body = await readJsonBody(req).catch(() => ({}));
  const mode = ["full", "audio", "package"].includes(body.mode) ? body.mode : "full";
  const jobs = await readPromoJobs(id);
  if (jobs.some((j) => j.status === "running")) {
    return sendError(res, 409, "已有宣传片任务正在执行，请等待完成");
  }
  const script = path.join(__dirname, "tools", "promo", "render_promo.py");
  if (!fs.existsSync(script)) return sendError(res, 422, "宣传片渲染脚本 tools/promo/render_promo.py 不存在");
  const py = (await resolveImagePython()) || "python";
  const jobId = `pj_${Date.now().toString(36)}_${crypto.randomBytes(2).toString("hex")}`;
  const logRel = `render/job_${jobId}.log`;
  const logAbs = path.join(dir, logRel);
  await fsp.mkdir(path.dirname(logAbs), { recursive: true });
  const job = {
    id: jobId,
    mode,
    status: "running",
    startedAt: new Date().toISOString(),
    finishedAt: null,
    exitCode: null,
    error: null,
    logRel,
    requestedBy: "workbench",
  };
  jobs.push(job);
  await writePromoJobs(id, jobs);
  const logStream = fs.createWriteStream(logAbs, { flags: "a" });
  logStream.write(`[${new Date().toISOString()}] start promo render mode=${mode} job=${jobId}\n`);
  let stderrTail = "";
  let child;
  try {
    child = spawn(py, ["-u", script, id, mode], {
      cwd: __dirname,
      env: { ...process.env, PYTHONIOENCODING: "utf-8" },
      windowsHide: true,
    });
  } catch (err) {
    logStream.end(`spawn error: ${err.message}\n`);
    job.status = "error";
    job.error = `无法启动渲染脚本：${err.message}`;
    job.finishedAt = new Date().toISOString();
    await writePromoJobs(id, jobs);
    return sendError(res, 500, job.error);
  }
  child.stdout.on("data", (d) => logStream.write(d));
  child.stderr.on("data", (d) => {
    stderrTail = (stderrTail + d.toString("utf8")).slice(-2000);
    logStream.write(d);
  });
  child.on("error", async (err) => {
    logStream.end(`process error: ${err.message}\n`);
    const cur = await readPromoJobs(id);
    const j = cur.find((x) => x.id === jobId);
    if (j) {
      j.status = "error";
      j.error = `渲染进程启动失败：${err.message}`;
      j.finishedAt = new Date().toISOString();
      await writePromoJobs(id, cur);
    }
  });
  child.on("close", async (code) => {
    logStream.end(`\n[${new Date().toISOString()}] exit code=${code}\n`);
    const cur = await readPromoJobs(id);
    const j = cur.find((x) => x.id === jobId);
    if (j && j.status === "running") {
      j.status = code === 0 ? "done" : "error";
      j.exitCode = code;
      j.finishedAt = new Date().toISOString();
      j.error = code === 0 ? null : firstLine(stderrTail) || `渲染脚本退出码 ${code}`;
      await writePromoJobs(id, cur);
    }
    log("宣传片任务结束", id, jobId, mode, `exit=${code}`);
  });
  log("宣传片任务开始", id, jobId, mode);
  sendJson(res, 202, { ok: true, job, info: await getPromoInfo(id) });
}

async function getSystemStatus() {
  const now = Date.now();
  if (systemStatusCache && now - systemStatusCache.at < 15000) return systemStatusCache.data;
  let remotionVersion = null;
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(MOTION_DIR, "node_modules", "remotion", "package.json"), "utf8"));
    remotionVersion = pkg.version;
  } catch {}
  const ff = await runProcess("ffmpeg", ["-version"], { timeoutMs: 4000 });
  const py = await resolveImagePython();
  const data = {
    ok: ff.code === 0,
    version: VERSION,
    node: process.version,
    ffmpeg: ff.code === 0,
    ffmpegVersion: ff.code === 0 ? firstLine(ff.stdout).split(" ").slice(0, 3).join(" ") : null,
    python: Boolean(py),
    remotion: { present: fs.existsSync(MOTION_DIR), version: remotionVersion },
    runningProductionJobs: activeProdJobs.size,
    uptimeSec: Math.round(process.uptime()),
    time: new Date().toISOString(),
  };
  systemStatusCache = { at: now, data };
  return data;
}

async function handleApi(req, res, url) {
  const parts = url.pathname.split("/").filter(Boolean);
  const method = req.method || "GET";

  if (parts[0] !== "api") return false;

  if (parts[1] === "health" && method === "GET") {
    sendJson(res, 200, { ok: true, name: "workbench", version: VERSION, time: new Date().toISOString() });
    return true;
  }

  if (parts[1] === "meta" && method === "GET") {
    sendJson(res, 200, getMeta());
    return true;
  }

  if (parts[1] === "integrations" && parts[2] === "status" && method === "GET") {
    sendJson(res, 200, {
      douyin: readDouyinStatus(),
      jianying: readJianyingStatus(),
      vision: getMeta().vision,
    });
    return true;
  }

  if (parts[1] === "douyin" && parts[2] === "overview" && parts.length === 3 && method === "GET") {
    sendJson(res, 200, readDouyinOverview());
    return true;
  }

  if (parts[1] === "motion" && parts[2] === "compositions" && parts.length === 3 && method === "GET") {
    sendJson(res, 200, await getMotionCatalog());
    return true;
  }

  if (parts[1] === "motion" && parts[2] === "generate" && parts.length === 3 && method === "POST") {
    await handleMotionGenerate(req, res);
    return true;
  }

  if (parts[1] === "projects" && parts.length === 2) {
    if (method === "GET") {
      sendJson(res, 200, { projects: await listProjects() });
      return true;
    }
    if (method === "POST") {
      const body = await readJsonBody(req);
      let name = typeof body.name === "string" ? body.name.trim() : "";
      if (!name) name = "未命名项目";
      if (name.length > 80) return sendError(res, 400, "项目名称最长 80 字"), true;
      const id = newProjectId();
      const project = createEmptyProject(id, name);
      if (body.settings && typeof body.settings === "object") {
        if (ASPECT_RATIOS.includes(body.settings.aspectRatio)) {
          project.settings.aspectRatio = body.settings.aspectRatio;
          project.settings.resolution =
            body.settings.aspectRatio === "16:9"
              ? "1920x1080"
              : body.settings.aspectRatio === "1:1"
                ? "1080x1080"
                : "1080x1920";
        }
        if (FPS_VALUES.includes(body.settings.fps)) project.settings.fps = body.settings.fps;
      }
      await fsp.mkdir(projectDir(id), { recursive: true });
      await writeProjectAtomic(project);
      log("创建项目", id, project.name);
      sendJson(res, 201, { project });
      return true;
    }
  }

  if (parts[1] === "projects" && parts.length === 3) {
    const id = parts[2];
    if (method === "GET") {
      const project = await readProject(id);
      if (!project) return sendError(res, 404, "项目不存在"), true;
      sendJson(res, 200, { project });
      return true;
    }
    if (method === "PATCH") {
      const body = await readJsonBody(req);
      const patch = body && typeof body.patch === "object" ? body.patch : body;
      const err = validatePatch(patch);
      if (err) return sendError(res, 400, err), true;
      const updated = await updateProject(id, patch);
      if (!updated) return sendError(res, 404, "项目不存在"), true;
      sendJson(res, 200, { project: updated });
      return true;
    }
  }

  if (parts[1] === "projects" && parts[3] === "storyboard" && (parts.length === 4 || parts.length === 5)) {
    const id = parts[2];
    const project = await readProject(id);
    if (!project) return sendError(res, 404, "项目不存在"), true;
    if (parts.length === 4 && (method === "PATCH" || method === "PUT")) {
      const body = await readJsonBody(req);
      const shots = validateManualShots(project, body.shots);
      let updated = null;
      await enqueueWrite(id, async () => {
        const cur = await readProject(id);
        if (!cur) throw httpError(404, "项目不存在");
        cur.storyboard = {
          ...(cur.storyboard || {}),
          status: "edited",
          shots,
          updatedAt: new Date().toISOString(),
        };
        cur.updatedAt = new Date().toISOString();
        await writeProjectAtomic(cur);
        updated = cur;
      });
      log("保存分镜", id, `${shots.length} 个镜头`);
      sendJson(res, 200, { project: updated });
      return true;
    }
    if (parts.length === 5 && parts[4] === "generate" && method === "POST") {
      await handleGenerateStoryboard(req, res, id);
      return true;
    }
  }

  if (parts[1] === "projects" && parts[3] === "assets" && parts.length >= 5) {
    const id = parts[2];
    const assetId = parts[4];
    const action = parts[5];
    const project = await readProject(id);
    if (!project) return sendError(res, 404, "项目不存在"), true;

    if (assetId === "import" && parts.length === 5 && method === "POST") {
      await handleUpload(req, res, id, url.searchParams.get("filename"));
      return true;
    }

    if (!ASSET_ID_RE.test(assetId)) return sendError(res, 400, "素材 ID 无效"), true;
    const asset = (project.assets || []).find((a) => a.id === assetId);

    if (parts.length === 5 && method === "PATCH") {
      const body = await readJsonBody(req);
      if ("favorite" in body && typeof body.favorite !== "boolean") {
        return sendError(res, 400, "favorite 必须是布尔值"), true;
      }
      if ("status" in body && !["normal", "pending", "excluded"].includes(body.status)) {
        return sendError(res, 400, "status 仅支持 normal / pending / excluded"), true;
      }
      if ("selected" in body && typeof body.selected !== "boolean") {
        return sendError(res, 400, "selected 必须是布尔值"), true;
      }
      if (!("favorite" in body) && !("status" in body) && !("selected" in body)) {
        return sendError(res, 400, "没有可更新的字段"), true;
      }
      let updatedAsset = null;
      let updatedProject = null;
      await enqueueWrite(id, async () => {
        const cur = await readProject(id);
        if (!cur) throw httpError(404, "项目不存在");
        const target = (cur.assets || []).find((a) => a.id === assetId);
        if (!target) throw httpError(404, "素材不存在");
        if ("favorite" in body) target.favorite = body.favorite;
        if ("status" in body) target.status = body.status;
        if ("selected" in body) target.selected = body.selected;
        cur.updatedAt = new Date().toISOString();
        await writeProjectAtomic(cur);
        updatedAsset = target;
        updatedProject = cur;
      });
      sendJson(res, 200, { asset: updatedAsset, project: updatedProject });
      return true;
    }

    if (parts.length === 5 && method === "DELETE") {
      let updatedProject = null;
      await enqueueWrite(id, async () => {
        const cur = await readProject(id);
        if (!cur) throw httpError(404, "项目不存在");
        const idx = (cur.assets || []).findIndex((a) => a.id === assetId);
        if (idx < 0) throw httpError(404, "素材不存在");
        cur.assets.splice(idx, 1);
        cur.updatedAt = new Date().toISOString();
        await writeProjectAtomic(cur);
        updatedProject = cur;
      });
      log("移除素材引用（源文件与缓存保留）", assetId);
      sendJson(res, 200, { project: updatedProject, removed: true, filesDeleted: false });
      return true;
    }

    if (parts.length === 6 && action === "analyze" && method === "POST") {
      if (!asset) return sendError(res, 404, "素材不存在"), true;
      await handleAnalyzeRequest(req, res, id, asset);
      return true;
    }

    if (parts.length === 6 && (method === "GET" || method === "HEAD")) {
      if (!asset) return sendError(res, 404, "素材不存在"), true;
      if (action === "thumb") {
        if (!asset.thumb) return sendError(res, 404, "该素材没有缩略图"), true;
        await serveProjectFile(req, res, safeProjectPath(id, asset.thumb), "image/jpeg");
        return true;
      }
      if (action === "preview") {
        if (asset.preview) {
          await serveProjectFile(req, res, safeProjectPath(id, asset.preview), "image/jpeg");
          return true;
        }
        if (asset.kind === "image") {
          const imgExt = path.extname(asset.filename || asset.source || "").toLowerCase();
          const browserSafe = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif", ".bmp", ".svg"]);
          const container = String(asset.format?.container || "").toUpperCase();
          const heifLike = container === "HEIF" || container === "HEIC" || imgExt === ".heic" || imgExt === ".heif";
          if (browserSafe.has(imgExt) && !heifLike) {
            await serveProjectFile(req, res, safeProjectPath(id, asset.source), asset.mime || "application/octet-stream");
            return true;
          }
          if (asset.thumb) {
            await serveProjectFile(req, res, safeProjectPath(id, asset.thumb), "image/jpeg");
            return true;
          }
          await serveProjectFile(req, res, safeProjectPath(id, asset.source), asset.mime || "application/octet-stream");
          return true;
        }
        return sendError(res, 404, "视频素材没有静态预览图"), true;
      }
      if (action === "frame") {
        const thumbRel = asset.thumb || asset.preview;
        if (asset.kind !== "video" || !asset.duration) {
          if (!thumbRel) return sendError(res, 404, "该素材没有缩略图"), true;
          await serveProjectFile(req, res, safeProjectPath(id, thumbRel), "image/jpeg");
          return true;
        }
        let frameT = Number(url.searchParams.get("t"));
        if (!Number.isFinite(frameT)) frameT = 0;
        frameT = Math.max(0, Math.min(Math.round(frameT * 2) / 2, Math.max(0, Number(asset.duration) - 0.1)));
        const framesDir = path.join(projectDir(id), "frames");
        await fsp.mkdir(framesDir, { recursive: true });
        const frameAbs = path.join(framesDir, `${asset.id}_${String(Math.round(frameT * 100)).padStart(7, "0")}.jpg`);
        if (!fs.existsSync(frameAbs)) {
          const r = await runProcess(
            "ffmpeg",
            ["-v", "error", "-y", "-ss", String(frameT), "-i", safeProjectPath(id, asset.source), "-frames:v", "1", "-vf", "scale=192:-2", "-q:v", "5", frameAbs],
            { timeoutMs: 30000 },
          );
          if (r.code !== 0 || !fs.existsSync(frameAbs)) {
            if (thumbRel) {
              await serveProjectFile(req, res, safeProjectPath(id, thumbRel), "image/jpeg");
              return true;
            }
            return sendError(res, 500, "截取视频画面失败"), true;
          }
        }
        await serveProjectFile(req, res, frameAbs, "image/jpeg");
        return true;
      }
      if (action === "file") {
        await serveProjectFile(req, res, safeProjectPath(id, asset.source), asset.mime || "application/octet-stream");
        return true;
      }
    }
  }

  /* ---------- 第六阶段：音频控制 ---------- */
  if (parts[1] === "projects" && parts[3] === "audio") {
    const id = parts[2];
    const project = await readProject(id);
    if (!project) return sendError(res, 404, "项目不存在"), true;

    if (parts.length === 4 && method === "GET") {
      sendJson(res, 200, getAudioState(project));
      return true;
    }

    if (parts.length === 5 && parts[4] === "import" && method === "POST") {
      return await handleAudioUpload(req, res, id, url.searchParams.get("filename"));
    }

    if (parts.length === 5 && parts[4] === "mix" && method === "POST") {
      await readJsonBody(req).catch(() => ({}));
      let result;
      try {
        result = await buildAudioMix(project);
      } catch (err) {
        if (err.statusCode) throw err;
        throw httpError(422, `混音失败：${err.message}`);
      }
      const updated = await saveAudioMixState(id, result);
      log("生成混音", id, `${result.mix.trackCount} 条音轨`, `${result.mix.durationSeconds.toFixed(2)}s`);
      sendJson(res, 200, { project: updated, audio: getAudioState(updated) });
      return true;
    }

    if (parts.length === 6 && parts[4] === "tracks" && (method === "PATCH" || method === "DELETE")) {
      const trackId = parts[5];
      if (!/^t_[a-f0-9]{8}$/.test(trackId)) return sendError(res, 400, "音轨 ID 无效"), true;
      if (method === "PATCH") {
        const body = await readJsonBody(req);
        const patch = {};
        if ("enabled" in body) {
          if (typeof body.enabled !== "boolean") return sendError(res, 400, "enabled 必须是布尔值"), true;
          patch.enabled = body.enabled;
        }
        if ("volume" in body) {
          const v = Number(body.volume);
          if (!Number.isFinite(v) || v < 0 || v > 2) return sendError(res, 400, "音量需在 0–200% 之间"), true;
          patch.volume = Math.round(v * 1000) / 1000;
        }
        if ("offset" in body) {
          const v = Number(body.offset);
          if (!Number.isFinite(v) || v < 0 || v > 600) return sendError(res, 400, "起始时间需在 0–600 秒之间"), true;
          patch.offset = Math.round(v * 1000) / 1000;
        }
        if ("loop" in body) {
          if (typeof body.loop !== "boolean") return sendError(res, 400, "loop 必须是布尔值"), true;
          patch.loop = body.loop;
        }
        if ("fadeIn" in body) {
          const v = Number(body.fadeIn);
          if (!Number.isFinite(v) || v < 0 || v > 10) return sendError(res, 400, "淡入时长需在 0–10 秒之间"), true;
          patch.fadeIn = Math.round(v * 100) / 100;
        }
        if ("fadeOut" in body) {
          const v = Number(body.fadeOut);
          if (!Number.isFinite(v) || v < 0 || v > 10) return sendError(res, 400, "淡出时长需在 0–10 秒之间"), true;
          patch.fadeOut = Math.round(v * 100) / 100;
        }
        if (!Object.keys(patch).length) return sendError(res, 400, "没有可更新的字段"), true;
        let updated = null;
        await enqueueWrite(id, async () => {
          const cur = await readProject(id);
          if (!cur) throw httpError(404, "项目不存在");
          cur.audio = cur.audio && typeof cur.audio === "object" ? cur.audio : { bgmEnabled: false, tracks: [] };
          const track = (cur.audio.tracks || []).find((t) => t && t.id === trackId);
          if (!track) throw httpError(404, "音轨不存在");
          Object.assign(track, patch);
          cur.audio.bgmEnabled = cur.audio.tracks.some((t) => t && t.kind === "user" && t.enabled !== false);
          cur.updatedAt = new Date().toISOString();
          await writeProjectAtomic(cur);
          updated = cur;
        });
        sendJson(res, 200, { project: updated, audio: getAudioState(updated) });
        return true;
      }
      let updated = null;
      await enqueueWrite(id, async () => {
        const cur = await readProject(id);
        if (!cur) throw httpError(404, "项目不存在");
        cur.audio = cur.audio && typeof cur.audio === "object" ? cur.audio : { bgmEnabled: false, tracks: [] };
        const tracks = Array.isArray(cur.audio.tracks) ? cur.audio.tracks : [];
        const idx = tracks.findIndex((t) => t && t.id === trackId);
        if (idx < 0) throw httpError(404, "音轨不存在");
        tracks.splice(idx, 1);
        cur.audio.tracks = tracks;
        cur.audio.bgmEnabled = tracks.some((t) => t && t.kind === "user" && t.enabled !== false);
        cur.updatedAt = new Date().toISOString();
        await writeProjectAtomic(cur);
        updated = cur;
      });
      log("移除音轨引用（音频文件保留）", id, trackId);
      sendJson(res, 200, { project: updated, audio: getAudioState(updated), removed: true, filesDeleted: false });
      return true;
    }

    if (parts.length === 6 && parts[4] === "source" && method === "PATCH") {
      const shotId = parts[5];
      const body = await readJsonBody(req);
      const patch = {};
      if ("enabled" in body) {
        if (typeof body.enabled !== "boolean") return sendError(res, 400, "enabled 必须是布尔值"), true;
        patch.enabled = body.enabled;
      }
      if ("volume" in body) {
        const v = Number(body.volume);
        if (!Number.isFinite(v) || v < 0 || v > 2) return sendError(res, 400, "音量需在 0–200% 之间"), true;
        patch.volume = Math.round(v * 1000) / 1000;
      }
      if ("fadeIn" in body) {
        const v = Number(body.fadeIn);
        if (!Number.isFinite(v) || v < 0 || v > 10) return sendError(res, 400, "淡入时长需在 0–10 秒之间"), true;
        patch.fadeIn = Math.round(v * 100) / 100;
      }
      if ("fadeOut" in body) {
        const v = Number(body.fadeOut);
        if (!Number.isFinite(v) || v < 0 || v > 10) return sendError(res, 400, "淡出时长需在 0–10 秒之间"), true;
        patch.fadeOut = Math.round(v * 100) / 100;
      }
      if (!Object.keys(patch).length) return sendError(res, 400, "没有可更新的字段"), true;
      const shots = Array.isArray(project.storyboard?.shots) ? project.storyboard.shots : [];
      if (!shots.some((s) => s.id === shotId)) return sendError(res, 404, "镜头不存在"), true;
      let updated = null;
      await enqueueWrite(id, async () => {
        const cur = await readProject(id);
        if (!cur) throw httpError(404, "项目不存在");
        cur.audio = cur.audio && typeof cur.audio === "object" ? cur.audio : { bgmEnabled: false, tracks: [] };
        const prefs = cur.audio.sourcePrefs && typeof cur.audio.sourcePrefs === "object" ? cur.audio.sourcePrefs : {};
        cur.audio.sourcePrefs = { ...prefs, [shotId]: { ...(prefs[shotId] || {}), ...patch } };
        cur.updatedAt = new Date().toISOString();
        await writeProjectAtomic(cur);
        updated = cur;
      });
      sendJson(res, 200, { project: updated, audio: getAudioState(updated) });
      return true;
    }
  }

  /* ---------- 第六阶段：视频制作 ---------- */
  if (parts[1] === "projects" && parts[3] === "production") {
    const id = parts[2];
    const project = await readProject(id);
    if (!project) return sendError(res, 404, "项目不存在"), true;

    if (parts.length === 4 && method === "GET") {
      let timeline = { shotCount: 0, durationSeconds: 0, error: null };
      try {
        const tl = buildTimeline(project);
        timeline = { shotCount: tl.items.length, durationSeconds: tl.duration, error: null };
      } catch (err) {
        timeline = { shotCount: 0, durationSeconds: 0, error: err.message };
      }
      sendJson(res, 200, {
        production: project.production || { jobs: [], outputs: [] },
        timeline,
        target: getTargetFormat(project),
        settings: project.settings || {},
        motion: { selectedId: project.motion?.selectedId || null },
        audio: {
          mix: project.audio?.mix || null,
          stems: Array.isArray(project.audio?.stems) ? project.audio.stems : [],
          bgmEnabled: Boolean(project.audio?.bgmEnabled),
        },
      });
      return true;
    }

    if (parts.length === 5 && parts[4] === "file" && (method === "GET" || method === "HEAD")) {
      const rel = String(url.searchParams.get("file") || "");
      if (!rel || rel.includes("\0") || path.isAbsolute(rel)) return sendError(res, 400, "文件路径无效"), true;
      const ext = path.extname(rel).toLowerCase();
      if (!PRODUCTION_FILE_EXTS.has(ext)) return sendError(res, 400, "不支持预览该文件类型"), true;
      let abs;
      try {
        abs = safeProjectPath(id, rel);
      } catch {
        return sendError(res, 400, "文件路径无效"), true;
      }
      const mime =
        ASSET_MIME[ext] ||
        MIME[ext] ||
        (ext === ".srt" || ext === ".ass"
          ? "text/plain; charset=utf-8"
          : ext === ".json"
            ? "application/json; charset=utf-8"
            : "application/octet-stream");
      await serveProjectFile(req, res, abs, mime, "no-cache");
      return true;
    }

    if (parts.length === 5 && parts[4] === "render" && method === "POST") {
      const body = await readJsonBody(req).catch(() => ({}));
      const result = await startProductionRenderTask(
        project,
        body.options && typeof body.options === "object" ? body.options : {},
      );
      sendJson(res, 202, { job: result.job, production: result.production });
      return true;
    }
  }

  /* ---------- 第七阶段：最终交付区 ---------- */
  if (parts[1] === "projects" && parts[3] === "delivery") {
    const id = parts[2];
    const project = await readProject(id);
    if (!project) return sendError(res, 404, "项目不存在"), true;

    if (parts.length === 5 && parts[4] === "info" && method === "GET") {
      sendJson(res, 200, await getDeliveryInfo(project));
      return true;
    }
    if (parts.length === 5 && parts[4] === "publish" && method === "POST") {
      await handleDeliveryPublish(req, res, id);
      return true;
    }
    if (parts.length === 5 && parts[4] === "rerender" && method === "POST") {
      await readJsonBody(req).catch(() => ({}));
      const saved =
        project.production?.options && typeof project.production.options === "object"
          ? project.production.options
          : {
              burnSubtitles: true,
              overlayAnimation: Boolean(project.motion?.selectedId),
              animationId: project.motion?.selectedId || null,
              animationOpacity: 1,
            };
      const result = await startProductionRenderTask(project, saved);
      await enqueueWrite(id, async () => {
        const cur = await readProject(id);
        if (!cur) return;
        cur.delivery = cur.delivery && typeof cur.delivery === "object" ? cur.delivery : { finalVideo: null, renders: [], history: [] };
        const renders = Array.isArray(cur.delivery.renders) ? cur.delivery.renders : [];
        renders.push({ jobId: result.job.id, requestedAt: new Date().toISOString(), options: saved });
        cur.delivery.renders = renders.slice(-20);
        cur.updatedAt = new Date().toISOString();
        await writeProjectAtomic(cur);
      });
      sendJson(res, 202, { job: result.job, production: result.production });
      return true;
    }
    if (parts.length === 5 && parts[4] === "open" && method === "POST") {
      await handleDeliveryOpen(req, res, id);
      return true;
    }
  }

  /* ---------- 系统状态 ---------- */
  if (parts[1] === "system" && parts[2] === "status" && parts.length === 3 && method === "GET") {
    sendJson(res, 200, await getSystemStatus());
    return true;
  }

  /* ---------- 第八阶段：宣传片工坊 ---------- */
  if (parts[1] === "projects" && parts[3] === "promo" && parts.length >= 5) {
    const id = parts[2];
    const project = await readProject(id);
    if (!project) return sendError(res, 404, "项目不存在"), true;
    const action = parts[4];

    if (action === "info" && parts.length === 5 && method === "GET") {
      sendJson(res, 200, await getPromoInfo(id));
      return true;
    }

    if (action === "save" && parts.length === 5 && method === "POST") {
      const body = await readJsonBody(req);
      let promo = await readPromoJson(id);
      if (!promo) return sendError(res, 422, "promo.json 尚未生成"), true;
      if (typeof body.title === "string") promo.title = body.title.trim().slice(0, 120);
      if (Array.isArray(body.formula)) {
        promo.formula = body.formula.map((x) => String(x).slice(0, 40)).slice(0, 6);
      }
      if (body.entry && typeof body.entry === "object") {
        promo.entry = { ...(promo.entry || {}) };
        if (typeof body.entry.label === "string") promo.entry.label = body.entry.label.trim().slice(0, 40);
        if (typeof body.entry.note === "string") promo.entry.note = body.entry.note.trim().slice(0, 60);
        if (typeof body.entry.url === "string") promo.entry.url = body.entry.url.trim().slice(0, 300);
      }
      if (Array.isArray(body.subtitleCues)) {
        promo.subtitleCues = body.subtitleCues
          .slice(0, 40)
          .map((c) => ({
            start: Math.max(0, Number(c.start) || 0),
            end: Math.max(0, Number(c.end) || 0),
            text: String(c.text || "").trim().slice(0, 200),
            accent: String(c.accent || "").trim().slice(0, 80),
          }))
          .filter((c) => c.end > c.start && c.text);
      }
      if (Array.isArray(body.voiceLines)) {
        const existing = new Map((promo.voiceLines || []).map((l) => [l.id, l]));
        promo.voiceLines = body.voiceLines.map((l) => {
          const src = existing.get(l.id) || {};
          return {
            ...src,
            id: String(l.id),
            speaker: String(l.speaker || src.speaker || "旁白").slice(0, 20),
            start: Number.isFinite(Number(l.start)) ? Number(l.start) : Number(src.start) || 0,
            end: Number.isFinite(Number(l.end)) ? Number(l.end) : Number(src.end) || 0,
            text: String(l.text || "").slice(0, 300),
          };
        });
      }
      if (body.copy && typeof body.copy === "object") {
        promo.copy = { ...(promo.copy || {}) };
        if (typeof body.copy.title === "string") promo.copy.title = body.copy.title.slice(0, 120);
        if (typeof body.copy.description === "string") promo.copy.description = body.copy.description.slice(0, 4000);
        if (typeof body.copy.pinnedComment === "string") promo.copy.pinnedComment = body.copy.pinnedComment.slice(0, 1000);
        if (Array.isArray(body.copy.tags)) promo.copy.tags = body.copy.tags.map((t) => String(t).slice(0, 40)).slice(0, 20);
      }
      promo.updatedAt = new Date().toISOString();
      await writePromoJson(id, promo);
      log("保存宣传片配置", id);
      sendJson(res, 200, { ok: true, info: await getPromoInfo(id) });
      return true;
    }

    if (action === "file" && parts.length === 5 && (method === "GET" || method === "HEAD")) {
      const rel = String(url.searchParams.get("rel") || "").replaceAll("\\", "/");
      if (!rel || rel.includes("\0") || rel.startsWith("/") || rel.split("/").includes("..") || path.isAbsolute(rel)) {
        return sendError(res, 400, "文件路径无效"), true;
      }
      const ext = path.extname(rel).toLowerCase();
      if (!PROMO_FILE_EXTS.has(ext)) return sendError(res, 400, "不支持访问该文件类型"), true;
      const dir = promoDirOf(id);
      const abs = path.normalize(path.join(dir, rel));
      if (!abs.startsWith(dir + path.sep)) return sendError(res, 400, "文件路径无效"), true;
      if (!fs.existsSync(abs)) return sendError(res, 404, "文件不存在"), true;
      let mime = ASSET_MIME[ext] || MIME[ext] || "application/octet-stream";
      if (ext === ".mp4") mime = "video/mp4";
      else if (ext === ".webm") mime = "video/webm";
      else if (ext === ".wav") mime = "audio/wav";
      else if (ext === ".jpg" || ext === ".jpeg") mime = "image/jpeg";
      else if (ext === ".png") mime = "image/png";
      else if (ext === ".json") mime = "application/json; charset=utf-8";
      else if ([".srt", ".ass", ".md", ".txt", ".vtt"].includes(ext)) mime = "text/plain; charset=utf-8";
      await serveProjectFile(req, res, abs, mime, "no-cache");
      return true;
    }

    if (action === "render" && parts.length === 5 && method === "POST") {
      await handlePromoRenderStart(req, res, id);
      return true;
    }

    if (action === "voice" && parts.length === 5 && method === "POST") {
      await handlePromoVoiceUpload(req, res, id, String(url.searchParams.get("lineId") || ""));
      return true;
    }

    if (action === "voice" && parts.length === 6 && method === "DELETE") {
      const lineId = parts[5];
      if (!/^[a-zA-Z0-9_]{2,16}$/.test(lineId)) return sendError(res, 400, "lineId 无效"), true;
      const promo = await readPromoJson(id);
      if (!promo) return sendError(res, 422, "promo.json 尚未生成"), true;
      promo.voiceOverrides = promo.voiceOverrides && typeof promo.voiceOverrides === "object" ? promo.voiceOverrides : {};
      delete promo.voiceOverrides[lineId];
      promo.updatedAt = new Date().toISOString();
      await writePromoJson(id, promo);
      try {
        await fsp.rm(path.join(promoDirOf(id), "assets", "audio", "voice_override", `${lineId}.wav`), { force: true });
      } catch {}
      log("移除真人录音", id, lineId);
      sendJson(res, 200, { ok: true, info: await getPromoInfo(id) });
      return true;
    }

    if (action === "open" && parts.length === 5 && method === "POST") {
      const body = await readJsonBody(req).catch(() => ({}));
      const target = body.target === "promo" ? "promo" : "deliver";
      const dir = promoDirOf(id);
      const abs = target === "promo" ? dir : path.join(dir, "deliver");
      if (!fs.existsSync(abs)) return sendError(res, 422, "目标文件夹还不存在"), true;
      try {
        let child;
        if (process.platform === "win32") child = spawn("explorer.exe", [abs], { detached: true, stdio: "ignore", windowsHide: false });
        else if (process.platform === "darwin") child = spawn("open", [abs], { detached: true, stdio: "ignore" });
        else child = spawn("xdg-open", [abs], { detached: true, stdio: "ignore" });
        child.on("error", () => {});
        child.unref();
      } catch (err) {
        return sendError(res, 500, `无法打开文件夹：${err.message}`), true;
      }
      sendJson(res, 200, { ok: true, path: abs });
      return true;
    }
  }

  return false;
}

async function serveStatic(req, res, url) {
  let rel = decodeURIComponent(url.pathname);
  if (rel === "/") rel = "/index.html";
  if (rel === "/landing" || rel.startsWith("/landing/")) {
    const landingDir = path.join(__dirname, "landing");
    const sub = rel === "/landing" || rel === "/landing/" ? "index.html" : rel.slice("/landing/".length);
    const landingTarget = path.normalize(path.join(landingDir, sub));
    if (!landingTarget.startsWith(landingDir + path.sep)) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }
    const ext = path.extname(landingTarget).toLowerCase();
    const mime = ext === ".mp4" ? "video/mp4" : ASSET_MIME[ext] || MIME[ext] || "application/octet-stream";
    await serveProjectFile(req, res, landingTarget, mime, "no-cache");
    return;
  }
  if (MOTION_PUBLIC_PREFIXES.some((p) => rel.startsWith(p))) {
    const motionTarget = path.normalize(path.join(MOTION_PUBLIC_DIR, rel));
    if (!motionTarget.startsWith(MOTION_PUBLIC_DIR + path.sep)) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }
    const ext = path.extname(motionTarget).toLowerCase();
    await serveProjectFile(
      req,
      res,
      motionTarget,
      ASSET_MIME[ext] || MIME[ext] || "application/octet-stream",
      "no-cache",
    );
    return;
  }
  const target = path.normalize(path.join(PUBLIC_DIR, rel));
  if (!target.startsWith(PUBLIC_DIR + path.sep) && target !== PUBLIC_DIR) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }
  try {
    const st = await fsp.stat(target);
    if (!st.isFile()) throw Object.assign(new Error("not file"), { code: "ENOENT" });
    const ext = path.extname(target).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Content-Length": st.size,
      "Cache-Control": "no-cache",
    });
    if (req.method === "HEAD") return res.end();
    fs.createReadStream(target).pipe(res);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not Found");
  }
}

const server = http.createServer(async (req, res) => {
  const started = Date.now();
  let url;
  try {
    url = new URL(req.url || "/", `http://${HOST}:${PORT}`);
  } catch {
    return sendError(res, 400, "无效的 URL");
  }
  try {
    if (req.method === "OPTIONS") {
      res.writeHead(204);
      return res.end();
    }
    if (url.pathname.startsWith("/api/")) {
      const handled = await handleApi(req, res, url);
      if (!handled) sendError(res, 404, "接口不存在");
    } else {
      await serveStatic(req, res, url);
    }
  } catch (err) {
    const status = err.statusCode || 500;
    if (status >= 500) log("请求错误", req.method, url.pathname, err.message);
    if (!res.headersSent) sendError(res, status, err.message || "服务器内部错误");
    else res.end();
  } finally {
    if (url.pathname.startsWith("/api/")) {
      log(req.method, url.pathname, res.statusCode, `${Date.now() - started}ms`);
    }
  }
});

// warm up projects dir
await fsp.mkdir(PROJECTS_DIR, { recursive: true });
await markInterruptedProductionJobs();

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`端口 ${PORT} 已被占用，请关闭占用进程或设置 PORT 后重试。`);
  } else {
    console.error("服务启动失败：", err.message);
  }
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  log(`AI 视频制作工作台已启动：http://${HOST}:${PORT}`);
  log(`项目目录：${PROJECTS_DIR}`);
  log(`Remotion 工程：${MOTION_DIR}`);
});
