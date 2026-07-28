import { StaticSceneObjectPreview } from "@/components/shader-studio";
import { resolveThreePreviewObject } from "@/components/shader-studio/three-catalog";

export function generateStaticParams() {
  return ["sphere", "torus", "icosahedron", "box", "torus-knot", "capsule", "star", "sparkle"]
    .map((object) => ({ object }));
}

export default async function SceneObjectPreviewPage({ params }: { params: Promise<{ object: string }> }) {
  const { object } = await params;
  return <StaticSceneObjectPreview object={resolveThreePreviewObject(object)} />;
}
