import { StaticSceneMaterialPreview } from "@/components/shader-studio";
import { resolveThreePreviewMaterial } from "@/components/shader-studio/three-catalog";

export function generateStaticParams() {
  return [
    "chrome", "matte", "glass", "toon", "iridescent", "liquid-chrome", "flow-field",
    "plasma", "caustics", "aurora", "smoke", "swirl", "silk", "neuro-noise", "waves",
  ].map((material) => ({ material }));
}

export default async function ScenePreviewPage({ params }: { params: Promise<{ material: string }> }) {
  const { material } = await params;
  return <StaticSceneMaterialPreview material={resolveThreePreviewMaterial(material)} />;
}
