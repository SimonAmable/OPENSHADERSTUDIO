import { StaticAsciiPreview } from "@/components/shader-studio";
import { resolveAsciiPreviewStyle } from "@/components/shader-studio/preview-recipes";

export function generateStaticParams() {
  return [
    "characters", "braille", "mixed", "hex-dump", "matrix", "dots", "cross", "diamond",
    "rings", "hearts", "stars", "hexagons", "triangles", "bubbles", "lines", "diagonal",
    "hatching", "contour", "dither", "pixel-art", "mosaic", "bricks", "voxel", "half-blocks", "disco",
  ].map((style) => ({ style }));
}

export default async function AsciiPreviewPage({ params }: { params: Promise<{ style: string }> }) {
  const { style } = await params;
  return <StaticAsciiPreview style={resolveAsciiPreviewStyle(style)} />;
}
