import { Composition } from "remotion";
import { HelloWorld } from "./HelloWorld";
import { Ripple } from "./Ripple";
import { RippleGold } from "./RippleGold";
import { Subtitles } from "./Subtitles";
import { DataDemo } from "./DataDemo";
import { PriceBars } from "./PriceBars";
import { ProfitContrast } from "./ProfitContrast";
import { SnowParallax } from "./SnowParallax";
import { BreathWipe } from "./BreathWipe";
import { SetCounter } from "./SetCounter";
import { RouteLine } from "./RouteLine";
import { EndCard } from "./EndCard";
import { Showcase } from "./Showcase";
import { EggPeel } from "./EggPeel";
import { WinterFilm } from "./WinterFilm";
import { CityShort } from "./CityShort";
import { CityIntro } from "./CityIntro";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="HelloWorld" component={HelloWorld} durationInFrames={150} fps={30} width={1080} height={1920} />
      <Composition id="Ripple" component={Ripple} durationInFrames={90} fps={30} width={1080} height={1920} />
      <Composition id="RippleGold" component={RippleGold} durationInFrames={90} fps={30} width={1080} height={1920} />
      <Composition id="Subtitles" component={Subtitles} durationInFrames={2468} fps={30} width={1080} height={1920} />
      <Composition id="DataDemo" component={DataDemo} durationInFrames={240} fps={30} width={1080} height={1920} />
      <Composition id="PriceBars" component={PriceBars} durationInFrames={150} fps={30} width={1080} height={1920} />
      <Composition id="ProfitContrast" component={ProfitContrast} durationInFrames={212} fps={30} width={1080} height={1920} />
      <Composition id="SnowParallax" component={SnowParallax} durationInFrames={75} fps={30} width={1080} height={1920} />
      <Composition id="BreathWipe" component={BreathWipe} durationInFrames={24} fps={30} width={1080} height={1920} />
      <Composition id="SetCounter1" component={() => <SetCounter group={1} />} durationInFrames={24} fps={30} width={1080} height={1920} />
      <Composition id="SetCounter2" component={() => <SetCounter group={2} />} durationInFrames={24} fps={30} width={1080} height={1920} />
      <Composition id="RouteLine" component={RouteLine} durationInFrames={90} fps={30} width={1080} height={1920} />
      <Composition id="EndCard" component={EndCard} durationInFrames={60} fps={30} width={1080} height={1920} />
      <Composition id="Showcase" component={Showcase} durationInFrames={300} fps={30} width={1080} height={1920} />
      <Composition id="EggPeel" component={EggPeel} durationInFrames={75} fps={30} width={1080} height={1920} />
      <Composition id="WinterFilm" component={WinterFilm} durationInFrames={2712} fps={30} width={1080} height={1920} />
      <Composition id="CityShort" component={CityShort} durationInFrames={300} fps={30} width={1080} height={1920} />
      <Composition id="CityIntro" component={CityIntro} durationInFrames={150} fps={30} width={1080} height={1920} />
    </>
  );
};