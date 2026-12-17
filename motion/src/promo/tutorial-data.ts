export const FPS = 30;
export const VIEW_W = 1440;
export const VIEW_H = 900;
export const PIP_W = 330;
export const PIP_H = 440;

export const STEPS = ["导入素材", "AI 分析素材", "智能分镜", "动画制作", "视频合成", "音频控制", "最终交付"];

export type Rect = { x: number; y: number; w: number; h: number };

export type TutorialLine = {
  id: string;
  kind: "opening" | "screen" | "closing";
  step: number; // 0-based index into STEPS
  text: string; // 口播原文
  caption?: string; // 画面字幕（默认与口播相同）
  dur: number; // seconds
  clip?: string; // public/tutorial/<clip>.mp4
  from?: number; // seconds into the clip
  crop?: Rect; // viewport pixels (1440x900) shown in the screen card
  focus?: Rect; // highlight rectangle in viewport pixels
  focusAt?: number; // seconds after segment start
  zoom?: [number, number];
  blur?: Rect[]; // viewport regions of the recording to blur out
  keys?: string[]; // small key-cap hints under the caption
};

export const TUTORIAL_LINES: TutorialLine[] = [
  { id: "L01", kind: "opening", step: 0, text: "这条视频，教你用 AI 视频工作台做一条自己的短片，一共七步。", dur: 4.5 },

  {
    id: "L02", kind: "screen", step: 0, dur: 8,
    text: "第一步，把照片和视频拖进素材库。原文件不会被改动，随时可以换。",
    clip: "import", from: 2.6, crop: { x: 150, y: 250, w: 1210, h: 560 }, focus: { x: 1226, y: 297, w: 99, h: 34 }, focusAt: 1.78, zoom: [1, 1.03],
  },
  {
    id: "L03", kind: "screen", step: 1, dur: 9,
    text: "第二步，点右上角的「分析全部」。AI 会逐个看懂画面，把场景、主体和亮点写出来。",
    clip: "analysis", from: 1.5, crop: { x: 150, y: 190, w: 1210, h: 710 }, focus: { x: 1218, y: 221, w: 112, h: 30 }, focusAt: 2.78, zoom: [1, 1.02],
  },
  {
    id: "L04", kind: "screen", step: 2, dur: 9,
    text: "第三步，点「AI 生成分镜」。它会挑好素材、排好顺序，再给每个镜头配一句字幕。",
    clip: "sb_ai", from: 1.0, crop: { x: 156, y: 190, w: 1200, h: 710 }, focus: { x: 1221, y: 209, w: 108, h: 34 }, focusAt: 3.38, zoom: [1, 1.02],
  },
  {
    id: "L05", kind: "screen", step: 2, dur: 4.5,
    text: "想改哪句字幕，先在时间线上点一下这个镜头。",
    clip: "edit_subtitle", from: 4.3, crop: { x: 160, y: 265, w: 1196, h: 635 }, focus: { x: 357, y: 784, w: 210, h: 78 }, focusAt: 1.44,
  },
  {
    id: "L06", kind: "screen", step: 2, dur: 5,
    text: "在右边改好文字，再点「应用并保存」。",
    clip: "edit_subtitle", from: 7.2, crop: { x: 440, y: 265, w: 916, h: 635 }, focus: { x: 1029, y: 622, w: 86, h: 30 }, focusAt: 3.7,
  },
  {
    id: "L07", kind: "screen", step: 2, dur: 7.5,
    text: "不喜欢它挑的素材？点「替换素材」，换成你自己想用的那一张。",
    clip: "replace", from: 3.3, crop: { x: 440, y: 265, w: 916, h: 635 }, focus: { x: 1122, y: 622, w: 74, h: 30 }, focusAt: 3.9,
  },
  {
    id: "L08", kind: "screen", step: 2, dur: 7.5,
    text: "下面这条是时间线。按住一个镜头左右拖动，就能调整顺序。",
    clip: "drag", from: 3.3, crop: { x: 160, y: 380, w: 900, h: 520 }, zoom: [1, 1.04], keys: ["按住镜头", "左右拖动"],
  },
  {
    id: "L09", kind: "screen", step: 2, dur: 6.5,
    text: "拖动镜头两端的白色竖条，可以把不要的部分裁掉。",
    clip: "trim", from: 4.3, crop: { x: 400, y: 380, w: 900, h: 520 }, focus: { x: 796, y: 780, w: 22, h: 86 }, focusAt: 1.6, keys: ["拖动两端竖条"],
  },
  {
    id: "L10", kind: "screen", step: 2, dur: 4.5,
    text: "按空格播放，随时检查效果。",
    clip: "play", from: 4.2, crop: { x: 160, y: 265, w: 1196, h: 635 }, focus: { x: 630, y: 673, w: 40, h: 40 }, focusAt: 0.9, keys: ["空格"],
  },
  {
    id: "L11", kind: "screen", step: 2, dur: 3.5,
    text: "哪一步改错了，按 Ctrl+Z 撤销。",
    clip: "undo", from: 4.6, crop: { x: 160, y: 380, w: 900, h: 520 }, focus: { x: 181, y: 702, w: 64, h: 30 }, focusAt: 2.3, keys: ["Ctrl", "Z"],
  },
  {
    id: "L12", kind: "screen", step: 3, dur: 8.5,
    text: "第四步，标题和转场可以在动画库里挑。先实时预览，满意再放进视频。",
    clip: "motion", from: 7.0, crop: { x: 160, y: 180, w: 1196, h: 600 }, focus: { x: 180, y: 586, w: 202, h: 77 }, focusAt: 2.45, zoom: [1, 1.02],
  },
  {
    id: "L13", kind: "screen", step: 4, dur: 8.5,
    text: "第五步，确认好字幕和动画的选项，点「开始制作渲染」，剩下的交给电脑。",
    clip: "production", from: 2.0, crop: { x: 150, y: 60, w: 970, h: 800 }, focus: { x: 185, y: 756, w: 615, h: 38 }, focusAt: 3.8,
    blur: [{ x: 836, y: 64, w: 286, h: 576 }],
  },
  {
    id: "L14", kind: "screen", step: 5, dur: 7.5,
    text: "第六步，调整配音和背景音乐的音量，试听满意了再导出。",
    clip: "audio", from: 2.6, crop: { x: 160, y: 180, w: 1196, h: 620 }, focus: { x: 1230, y: 210, w: 99, h: 30 }, focusAt: 4.5,
  },
  {
    id: "L15", kind: "screen", step: 6, dur: 4,
    text: "第七步，点「重新发布打包」。",
    clip: "delivery", from: 0.7, crop: { x: 150, y: 60, w: 970, h: 800 }, focus: { x: 1018, y: 211, w: 74, h: 30 }, focusAt: 3.2,
  },
  {
    id: "L16", kind: "screen", step: 6, dur: 4.5,
    text: "成片、字幕、音轨和工程文件会一起打包好。",
    clip: "delivery", from: 3.2, crop: { x: 160, y: 380, w: 690, h: 520 },
  },
  {
    id: "L16b", kind: "screen", step: 6, dur: 7,
    text: "所有素材和成片都保存在你自己的电脑上，只有调用 AI 模型时才会联网。",
    clip: "import", from: 0.2, crop: { x: 150, y: 250, w: 1210, h: 560 },
  },
  { id: "L17", kind: "closing", step: 6, text: "工作台入口放在置顶评论。按这七步，你也可以做出自己的第一条短片。", dur: 8.5 },
];
