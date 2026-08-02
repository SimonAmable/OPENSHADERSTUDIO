import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shader Studio — Design visuals that move",
  description: "Free animated shaders, motion presets, and visual systems that make interfaces feel more alive.",
};

export default function LandingLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
