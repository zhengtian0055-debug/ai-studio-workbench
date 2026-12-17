import { AbsoluteFill } from "remotion";

export const HelloWorld: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#0b1020",
        color: "white",
        justifyContent: "center",
        alignItems: "center",
        fontSize: 60,
      }}
    >
      Remotion motion ready
    </AbsoluteFill>
  );
};