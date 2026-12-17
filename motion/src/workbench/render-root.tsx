import React from "react";
import { Composition, registerRoot } from "remotion";
import { EXISTING_COMPOSITIONS } from "./registry";
import { GENERATED_COMPOSITIONS } from "./generated-registry";

const ALL = [...EXISTING_COMPOSITIONS, ...GENERATED_COMPOSITIONS];

// Remotion composition ids 不允许下划线，AI 组件 id（gen_xxx）在渲染入口映射为 gen-xxx
export const toRemotionId = (id: string) => String(id).replace(/[^a-zA-Z0-9一-鿿-]/g, "-");

const WorkbenchRoot: React.FC = () => (
  <>
    {ALL.map((c) => (
      <Composition
        key={c.id}
        id={toRemotionId(c.id)}
        component={c.component}
        durationInFrames={c.durationInFrames}
        fps={c.fps}
        width={c.width}
        height={c.height}
      />
    ))}
  </>
);

registerRoot(WorkbenchRoot);