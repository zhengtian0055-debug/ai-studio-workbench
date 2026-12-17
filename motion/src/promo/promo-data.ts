export type SubtitleCue = {
  start: number; // seconds
  end: number;
  text: string;
  accent?: string;
};

export type PromoData = {
  title: string;
  formula: string[];
  entry: {
    label: string;
    note: string;
    url: string; // 为空时只显示 label · note；填写真实公开网址后显示网址
  };
  subtitleCues: SubtitleCue[];
  copy: {
    title: string;
    description: string;
    tags: string[];
    pinnedComment: string;
  };
};

export const DEFAULT_PROMO_DATA: PromoData = {
  title: "我让 AI 给自己造了一个视频工作室",
  formula: ["一个人", "AI", "一套工作流", "一个视频创作工作室"],
  entry: {
    label: "工作台入口",
    note: "见置顶评论",
    url: "",
  },
  subtitleCues: [
    { start: 0.3, end: 4.85, text: "素材太多，剪辑太麻烦？", accent: "太麻烦" },
    { start: 5.25, end: 10.7, text: "我给自己造了一个 AI 视频工作室。", accent: "AI 视频工作室" },
    { start: 11.2, end: 17.6, text: "第一步：导入素材。", accent: "导入素材" },
    { start: 18.2, end: 24.6, text: "第二步：AI 看懂你的素材。", accent: "看懂你的素材" },
    { start: 25.2, end: 32.6, text: "第三步：AI 规划分镜。", accent: "规划分镜" },
    { start: 33.2, end: 40.6, text: "第四步：动画与视频制作。", accent: "动画与视频制作" },
    { start: 41.2, end: 48.6, text: "第五步：导出完整作品。", accent: "导出完整作品" },
    { start: 50.0, end: 55.6, text: "我以为终于可以下班了。", accent: "下班" },
    { start: 57.45, end: 59.6, text: "……好的，第一张。", accent: "第一张" },
    { start: 59.72, end: 63.35, text: "原来，AI 工作室也有加班的时候。", accent: "加班" },
  ],
  copy: {
    title: "我让 AI 给自己造了一个视频工作室，结果它开始加班了",
    description:
      "这不是一个只会聊天的 AI，而是一套真的能出片的工作流：AI 模型负责看懂素材、规划分镜，本地工具负责动画、合成和渲染，最后把成片、字幕、音轨和工程文件一起打包。\n\n这条视频用 7 步实操，手把手带你看完整个工作台怎么用：导入素材 → AI 看懂素材 → 规划分镜 → 动画制作 → 视频合成 → 音频控制 → 最终交付。视频里的每一步都是真实工作台录制，不是概念演示。\n\n这个视频里的小剪，就是我给这套工作流做的“数字工位”。想了解工作台怎么用、看真实操作演示入口，可以看置顶评论。\n\n（说明：目前它还不是全自动的“一键出片”，目标、素材选择和最终审核仍然由人来定。）",
    tags: ["#AI视频制作", "#AI工作流", "#视频剪辑", "#效率工具", "#AI给自己打工", "#实操教程"],
    pinnedComment:
      "想了解这个 AI 视频工作台怎么用、查看真实操作演示入口，请回复或私信「工作台」；公开访问链接确定后会更新在这里。",
  },
};

export const SCENES = [
  { id: "S01", start: 0, end: 5, name: "开场钩子" },
  { id: "S02", start: 5, end: 11, name: "工作室亮相" },
  { id: "S03", start: 11, end: 18, name: "01 素材导入" },
  { id: "S04", start: 18, end: 25, name: "02 素材分析" },
  { id: "S05", start: 25, end: 33, name: "03 分镜规划" },
  { id: "S06", start: 33, end: 41, name: "04 动画与视频制作" },
  { id: "S07", start: 41, end: 49, name: "05 音频与交付" },
  { id: "S08", start: 49, end: 56, name: "以为下班了" },
  { id: "S09", start: 56, end: 64, name: "反转与结尾公式" },
] as const;

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const DURATION_SECONDS = 64;
export const DURATION_FRAMES = DURATION_SECONDS * FPS;

// 蓝白清爽主题（工作台同源色板） + 小剪橙
export const COLORS = {
  bg: "#F4F7FC",
  bg2: "#EAF1FB",
  panel: "#FFFFFF",
  orange: "#FF8A3D",
  orangeSoft: "#FFB27A",
  orangeDeep: "#D9601A",
  cream: "#FFF9F2",
  ink: "#172033",
  cyan: "#22A7B8",
  green: "#16A779",
  blue: "#3978F6",
  blueDark: "#2457C5",
  blueSoft: "#EAF2FF",
  muted: "#8490A3",
  line: "#E3E9F2",
  sub: "#5C6B82",
};

export const FONT =
  "'Microsoft YaHei', 'Noto Sans SC', 'PingFang SC', 'Source Han Sans SC', sans-serif";

// 每个场景实际使用的真实录制片段（见 promo/public/scenes/）
export const SCENE_CLIPS = {
  home: "scenes/scene_home.mp4",
  import: "scenes/scene_import.mp4",
  analysis: "scenes/scene_analysis.mp4",
  storyboard: "scenes/scene_storyboard.mp4",
  motion: "scenes/scene_motion.mp4",
  production: "scenes/scene_production.mp4",
  audio: "scenes/scene_audio.mp4",
  delivery: "scenes/scene_delivery.mp4",
};