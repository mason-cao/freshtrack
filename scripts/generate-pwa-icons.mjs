import { writeFileSync } from "node:fs";
import sharp from "sharp";
import paths from "../src/components/brand/logo-paths.json" with { type: "json" };

const SAGE = "#527a52";
const CREAM = "#fffdf7";
const TILE = 512;
const { f } = paths;

// The f is centered on its outline, matching LogoMark in src/components/brand/logo.tsx.
function iconSvg({ radius, inkHeight, title }) {
  const scale = inkHeight / f.height;
  const x = (TILE - f.width * scale) / 2;
  const y = (TILE - inkHeight) / 2;
  const a11y = title ? ` role="img" aria-labelledby="title"` : "";
  const titleTag = title ? `\n  <title id="title">${title}</title>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE}" height="${TILE}" viewBox="0 0 ${TILE} ${TILE}"${a11y}>${titleTag}
  <rect width="${TILE}" height="${TILE}" rx="${radius}" fill="${SAGE}"/>
  <path fill="${CREAM}" transform="translate(${x} ${y}) scale(${scale})" d="${f.d}"/>
</svg>
`;
}

// Browser tabs and installed apps that show the icon as is.
const rounded = iconSvg({ radius: 112, inkHeight: 300, title: "FreshTrack" });
// iOS and Android mask these themselves, so they fill the square. The maskable
// f is smaller to stay inside Android's circular safe zone.
const fullBleed = iconSvg({ radius: 0, inkHeight: 300 });
const maskable = iconSvg({ radius: 0, inkHeight: 240 });

writeFileSync("public/icon.svg", rounded);

for (const [file, svg, size] of [
  ["public/icon-192.png", rounded, 192],
  ["public/icon-512.png", rounded, 512],
  ["public/icon-512-maskable.png", maskable, 512],
  ["public/apple-touch-icon.png", fullBleed, 180],
]) {
  await sharp(Buffer.from(svg)).resize(size, size).png({ compressionLevel: 9 }).toFile(file);
}
