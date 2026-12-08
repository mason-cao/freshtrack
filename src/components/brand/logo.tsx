import paths from "./logo-paths.json";

const { wordmark, f } = paths;

// The app icon is a 512 tile. The f is centered on its own outline, not on
// its type spacing, so the hook and the crossbar sit the same distance from
// each edge.
const TILE = 512;
const TILE_RADIUS = 112;
const F_INK_HEIGHT = 300;
const F_SCALE = F_INK_HEIGHT / f.height;
const F_X = (TILE - f.width * F_SCALE) / 2;
const F_Y = (TILE - F_INK_HEIGHT) / 2;

/** The FreshTrack name in outlined Young Serif, so it never waits on a font. Size it by height. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <svg
      viewBox={`0 0 ${wordmark.width} ${wordmark.height}`}
      role="img"
      aria-label="FreshTrack"
      fill="currentColor"
      className={className}
    >
      <path d={wordmark.d} />
    </svg>
  );
}

/** The app icon: a cream f on a sage tile. Pass label when it stands alone as a link. */
export function LogoMark({ className, label }: { className?: string; label?: string }) {
  return (
    <svg
      viewBox={`0 0 ${TILE} ${TILE}`}
      className={className}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      <rect width={TILE} height={TILE} rx={TILE_RADIUS} className="fill-sage-500" />
      <path
        d={f.d}
        transform={`translate(${F_X} ${F_Y}) scale(${F_SCALE})`}
        className="fill-warm-white"
      />
    </svg>
  );
}
