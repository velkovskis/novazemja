import type { Terrain } from "../../rules/board";

/** In-house terrain marks, drawn on a 40 × 40 box centred on 0,0, one stroke weight. */
const paths: Record<Terrain, string> = {
  wood: "M0 -18 L11 -3 H5 L14 10 H-14 L-5 -3 H-11 Z M0 10 V18",
  wool: "M0 -14 A14 14 0 1 1 -0.1 -14 Z M-13 -5 C-5 -1 5 -1 13 -5 M-14 3 C-5 9 5 9 14 3 M-5 -13 C3 -6 5 4 1 14 M11 9 Q17 15 19 9",
  wheat:
    "M0 18 V-14 M0 -4 Q-9 -5 -10 -13 Q-2 -12 0 -4 M0 -4 Q9 -5 10 -13 Q2 -12 0 -4 M0 6 Q-9 5 -10 -3 Q-2 -2 0 6 M0 6 Q9 5 10 -3 Q2 -2 0 6 M0 -14 Q-4 -18 0 -21 Q4 -18 0 -14",
  marble: "M-14 -6 L0 -14 L14 -6 V10 L0 18 L-14 10 Z M-14 -6 L0 2 L14 -6 M0 2 V18",
  ore: "M-15 17 L7 -5 M-6 -14 Q8 -15 16 0 M-6 -14 Q4 -8 7 -5 M16 0 Q10 -2 7 -5",
  lake: "M-18 -4 q4.5 -5 9 0 t9 0 t9 0 t9 0 M-18 6 q4.5 -5 9 0 t9 0 t9 0 t9 0",
};

export function TerrainGlyph({ terrain, x, y, scale = 1 }: { terrain: Terrain; x: number; y: number; scale?: number }) {
  return <path className="glyph" d={paths[terrain]} transform={`translate(${x} ${y}) scale(${scale})`} />;
}

/** The Невреме: a flat storm cloud with a bolt, about 72 × 46 board units, centred on x, y. */
export function Storm({ x, y }: { x: number; y: number }) {
  return (
    <g className="storm" data-storm transform={`translate(${x} ${y})`}>
      <path className="storm-bolt" d="M-3 4 L-11 20 L-2 18 L-6 28 L9 10 L0 12 L5 4 Z" />
      <path className="storm-cloud" d="M-32 8 A11 11 0 0 1 -23 -10 A17 17 0 0 1 8 -18 A14 14 0 0 1 31 -4 A10 10 0 0 1 29 8 Z" />
    </g>
  );
}
