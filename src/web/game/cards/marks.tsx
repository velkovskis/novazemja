/** In-house marks for Развојни карти and the awards, on the terrain glyphs' 40 × 40 box centred on 0,0, one stroke weight. */
export type MarkKind = "knight" | "roadBuilding" | "yearOfPlenty" | "monopoly" | "victoryPoint" | "card";

const rays = Array.from({ length: 8 }, (_, i) => {
  const a = (i * Math.PI) / 4;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return `M${(11 * c).toFixed(1)} ${(11 * s).toFixed(1)} L${(17 * c).toFixed(1)} ${(17 * s).toFixed(1)}`;
}).join(" ");

const paths: Record<MarkKind, string> = {
  // A sun: a disc with eight short rays.
  knight: `M0 -7 A7 7 0 1 1 -0.1 -7 Z ${rays}`,
  // A road running into the distance, its centre line dashed.
  roadBuilding: "M-15 17 L-5 -17 M15 17 L5 -17 M0 15 V9 M0 3 V-2 M0 -8 V-12",
  // A harvest basket with its handle.
  yearOfPlenty: "M-16 -2 H16 L11 16 H-11 Z M-10 -2 Q0 -20 10 -2 M-5 -2 L-3 16 M5 -2 L3 16",
  // A funnel: every card of one kind gathered in.
  monopoly: "M-17 -15 H17 L5 1 V16 L-5 11 V1 Z M-9 -8 H9",
  // A tower with battlements and a gate.
  victoryPoint: "M-12 17 V-16 H-6 V-11 H-2 V-16 H2 V-11 H6 V-16 H12 V17 Z M-4 17 V9 A4 4 0 0 1 4 9 V17 M-12 -8 H12",
  // A card, for counts of hidden cards.
  card: "M-10 -16 H10 A2 2 0 0 1 12 -14 V14 A2 2 0 0 1 10 16 H-10 A2 2 0 0 1 -12 14 V-14 A2 2 0 0 1 -10 -16 Z M-5 -6 L0 -11 L5 -6 M-5 6 L0 11 L5 6",
};

/** A Развојна карта's mark as an inline icon; `className` sizes and colours it. */
export function CardMark({ kind, className = "card-mark" }: { kind: MarkKind; className?: string }) {
  return (
    <svg className={className} data-card={kind} viewBox="-22 -22 44 44" aria-hidden>
      <path className="glyph" d={paths[kind]} />
    </svg>
  );
}
