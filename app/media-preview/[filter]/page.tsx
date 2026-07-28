import { StaticMediaPreview } from "@/components/shader-studio";
import { resolveMediaPreviewFilter } from "@/components/shader-studio/media-catalog";

export function generateStaticParams() {
  return [
    "paper-water", "paper-fluted-glass", "paper-texture", "paper-image-dithering",
    "paper-halftone-dots", "paper-halftone-cmyk", "paper-liquid-metal", "paper-heatmap",
    "paper-gem-smoke", "vfx-glitch", "vfx-chromatic", "vfx-rgb-shift", "vfx-scanline",
    "vfx-pixelate", "vfx-bloom", "vfx-fluid",
  ].map((filter) => ({ filter }));
}

export default async function MediaPreviewPage({ params }: { params: Promise<{ filter: string }> }) {
  const { filter } = await params;
  return <StaticMediaPreview filter={resolveMediaPreviewFilter(filter)} />;
}
