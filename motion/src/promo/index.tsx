import React from "react";
import { Composition, registerRoot } from "remotion";
import Promo from "./Promo";
import Cover from "./Cover";
import Tutorial, { TUTORIAL_DURATION_FRAMES } from "./Tutorial";
import { DURATION_FRAMES, FPS, HEIGHT, WIDTH } from "./promo-data";

const PromoRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="Promo"
        component={Promo}
        durationInFrames={DURATION_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{}}
      />
      <Composition
        id="Tutorial"
        component={Tutorial}
        durationInFrames={TUTORIAL_DURATION_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ pipSrc: "" }}
      />
      <Composition
        id="PromoCover"
        component={Cover}
        durationInFrames={1}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
    </>
  );
};

registerRoot(PromoRoot);

export default PromoRoot;