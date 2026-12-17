import type { ComponentType } from "react";
import type { PreviewComposition } from "../registry";
import KineticPunch from "./KineticPunch";
import LiquidWipe from "./LiquidWipe";
import GlitchSlice from "./GlitchSlice";
import CardFlip from "./CardFlip";
import ParallaxLayers from "./ParallaxLayers";
import ParticleRing from "./ParticleRing";
import LightSweep from "./LightSweep";
import SplitReveal from "./SplitReveal";
import ZoomPunch from "./ZoomPunch";
import SketchMark from "./SketchMark";
import Countdown from "./Countdown";
import HudReadout from "./HudReadout";
import Typewriter from "./Typewriter";
import StickerPop from "./StickerPop";
import GlassStack from "./GlassStack";
import MeshBlob from "./MeshBlob";

/**
 * 16 个新增动效预设（1080×1920，30fps）。
 * 元数据需与 src/workbench/catalog.json 的 existing 数组保持一致（构建脚本只读取该数组）。
 */
export const PRESET_COMPOSITIONS: Omit<PreviewComposition, "source">[] = [
  {
    id: "KineticPunch",
    title: "逐字冲击 · 动力学文字",
    component: KineticPunch,
    durationInFrames: 105,
    fps: 30,
    width: 1080,
    height: 1920,
    group: "文字动效",
    description: "文字逐字砸入画面，落点挤压拉伸并带拖影模糊，蓝色横线扫出（可改文字）",
    transparent: true,
  },
  {
    id: "GlitchSlice",
    title: "故障切片 · RGB 分离",
    component: GlitchSlice,
    durationInFrames: 90,
    fps: 30,
    width: 1080,
    height: 1920,
    group: "文字动效",
    description: "标题以横向切片错位与 RGB 分离出现，随后收束为干净的字（可改文字）",
    transparent: true,
  },
  {
    id: "LightSweep",
    title: "光泽标题条",
    component: LightSweep,
    durationInFrames: 75,
    fps: 30,
    width: 1080,
    height: 1920,
    group: "文字动效",
    description: "深色玻璃标题条从左展开，高光斜扫条面（可改文字）",
    transparent: true,
  },
  {
    id: "SketchMark",
    title: "手绘圈注 · 划重点",
    component: SketchMark,
    durationInFrames: 90,
    fps: 30,
    width: 1080,
    height: 1920,
    group: "文字动效",
    description: "一行字淡入后，蓝色马克笔手绘圈出关键词并拉出下划线（可改文字）",
    transparent: true,
  },
  {
    id: "Typewriter",
    title: "打字机 · 纸张进纸",
    component: Typewriter,
    durationInFrames: 165,
    fps: 30,
    width: 1080,
    height: 1920,
    group: "文字动效",
    description: "纸卡升入，文字逐字敲出、光标闪烁，写满后自动进纸（可改文案）",
    transparent: true,
  },
  {
    id: "LiquidWipe",
    title: "液态转场",
    component: LiquidWipe,
    durationInFrames: 60,
    fps: 30,
    width: 1080,
    height: 1920,
    group: "转场动效",
    description: "蓝色液面涌入盖满画面再流出，柔边带高光，适合叠在两段素材之间",
    transparent: true,
  },
  {
    id: "SplitReveal",
    title: "四向分屏取景框",
    component: SplitReveal,
    durationInFrames: 90,
    fps: 30,
    width: 1080,
    height: 1920,
    group: "转场动效",
    description: "四块半透明板从上下左右滑入围出中心画框，标题弹入（可改文字）",
    transparent: true,
  },
  {
    id: "ZoomPunch",
    title: "速度线冲击",
    component: ZoomPunch,
    durationInFrames: 60,
    fps: 30,
    width: 1080,
    height: 1920,
    group: "转场动效",
    description: "文字带运动模糊猛地放大，放射速度线与冲击波扩散（可改文字）",
    transparent: true,
  },
  {
    id: "Countdown",
    title: "片头倒计时 3-2-1",
    component: Countdown,
    durationInFrames: 96,
    fps: 30,
    width: 1080,
    height: 1920,
    group: "转场动效",
    description: "电影片头式倒计时：蓝色旋转 wipe、刻度点亮、帧计数，最后闪出“开始”",
    transparent: false,
  },
  {
    id: "CardFlip",
    title: "3D 卡片翻转",
    component: CardFlip,
    durationInFrames: 90,
    fps: 30,
    width: 1080,
    height: 1920,
    group: "图形动效",
    description: "卡片从背面翻转 180° 到正面，落定后光带扫过卡面（可改文字）",
    transparent: true,
  },
  {
    id: "ParticleRing",
    title: "粒子成环",
    component: ParticleRing,
    durationInFrames: 100,
    fps: 30,
    width: 1080,
    height: 1920,
    group: "图形动效",
    description: "粒子从中心炸开后收拢成一枚旋转光环，中心文字弹入",
    transparent: true,
  },
  {
    id: "HudReadout",
    title: "HUD 数据读出",
    component: HudReadout,
    durationInFrames: 120,
    fps: 30,
    width: 1080,
    height: 1920,
    group: "图形动效",
    description: "四角括号展开，数字以机械滚轮计数到目标值，进度条同步填充（可改数值）",
    transparent: true,
  },
  {
    id: "StickerPop",
    title: "贴纸弹跳",
    component: StickerPop,
    durationInFrames: 90,
    fps: 30,
    width: 1080,
    height: 1920,
    group: "图形动效",
    description: "多枚带白边的贴纸依次弹入，带过冲、旋转回弹与星光",
    transparent: true,
  },
  {
    id: "GlassStack",
    title: "玻璃卡片层叠",
    component: GlassStack,
    durationInFrames: 120,
    fps: 30,
    width: 1080,
    height: 1920,
    group: "图形动效",
    description: "磨砂玻璃卡片依次升入并扇形叠放，前卡显示标题与数据（可改文字）",
    transparent: false,
  },
  {
    id: "ParallaxLayers",
    title: "多层视差 · 山丘",
    component: ParallaxLayers,
    durationInFrames: 120,
    fps: 30,
    width: 1080,
    height: 1920,
    group: "氛围背景",
    description: "天空、太阳与四层山丘以不同速度漂移形成纵深，标题慢速反向移动（可改文字）",
    transparent: false,
  },
  {
    id: "MeshBlob",
    title: "流光渐变背景",
    component: MeshBlob,
    durationInFrames: 150,
    fps: 30,
    width: 1080,
    height: 1920,
    group: "氛围背景",
    description: "五团柔焦色块缓慢漂移、形态起伏，叠细微噪点，可无缝循环",
    transparent: false,
  },
];

export const PRESET_COMPONENTS: Record<string, ComponentType<any>> = Object.fromEntries(
  PRESET_COMPOSITIONS.map((c) => [c.id, c.component]),
);
