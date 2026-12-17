import type { ComponentType } from "react";
import { HelloWorld } from "../HelloWorld";
import { Ripple } from "../Ripple";
import { RippleGold } from "../RippleGold";
import { Subtitles } from "../Subtitles";
import { DataDemo } from "../DataDemo";
import { PriceBars } from "../PriceBars";
import { ProfitContrast } from "../ProfitContrast";
import { SnowParallax } from "../SnowParallax";
import { BreathWipe } from "../BreathWipe";
import { SetCounter } from "../SetCounter";
import { RouteLine } from "../RouteLine";
import { EndCard } from "../EndCard";
import { Showcase } from "../Showcase";
import { EggPeel } from "../EggPeel";
import { WinterFilm } from "../WinterFilm";
import { CityShort } from "../CityShort";
import { CityIntro } from "../CityIntro";
import catalog from "./catalog.json";
import { PRESET_COMPONENTS } from "./presets";

export type PreviewComposition = {
  id: string;
  title: string;
  component: ComponentType<any>;
  durationInFrames: number;
  fps: number;
  width: number;
  height: number;
  group: string;
  description: string;
  transparent: boolean;
  source: "existing" | "generated";
};

const SetCounter1: ComponentType = () => <SetCounter group={1} />;
const SetCounter2: ComponentType = () => <SetCounter group={2} />;

const COMPONENTS: Record<string, ComponentType<any>> = {
  HelloWorld,
  Ripple,
  RippleGold,
  Subtitles,
  DataDemo,
  PriceBars,
  ProfitContrast,
  SnowParallax,
  BreathWipe,
  SetCounter1,
  SetCounter2,
  RouteLine,
  EndCard,
  Showcase,
  EggPeel,
  WinterFilm,
  CityShort,
  CityIntro,
  // 16 个新增动效预设（src/workbench/presets/*），元数据在 catalog.json existing 段末尾
  ...PRESET_COMPONENTS,
};

type CatalogEntry = Omit<PreviewComposition, "component" | "source">;

export const EXISTING_COMPOSITIONS: PreviewComposition[] = (catalog.existing as CatalogEntry[]).map(
  (entry) => ({
    ...entry,
    component: COMPONENTS[entry.id],
    source: "existing" as const,
  }),
);
