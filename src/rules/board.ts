export type Resource = "wood" | "wool" | "wheat" | "marble" | "ore";
export type Terrain = Resource | "lake";

/** The 5 resources, in the order players see them. */
export const resources: readonly Resource[] = ["wood", "marble", "wool", "wheat", "ore"];

/** A Поле: pointy-top, axial (q, r) with r growing southward. */
export type Hex = { readonly name: string; readonly terrain: Terrain; readonly q: number; readonly r: number };

export const hexes: readonly Hex[] = [
  { name: "Осогово", terrain: "wood", q: 4, r: -1 },
  { name: "Шар Планина", terrain: "wool", q: 1, r: 0 },
  { name: "Кумановско", terrain: "wheat", q: 2, r: 0 },
  { name: "Злетово", terrain: "ore", q: 3, r: 0 },
  { name: "Саса", terrain: "ore", q: 4, r: 0 },
  { name: "Горна Бањица", terrain: "marble", q: 0, r: 1 },
  { name: "Скопско Поле", terrain: "wheat", q: 1, r: 1 },
  { name: "Овче Поле", terrain: "wool", q: 2, r: 1 },
  { name: "Брегалница", terrain: "wool", q: 3, r: 1 },
  { name: "Малешево", terrain: "wood", q: 4, r: 1 },
  { name: "Маврово", terrain: "wood", q: -1, r: 2 },
  { name: "Кичевско", terrain: "wool", q: 0, r: 2 },
  { name: "Сивец", terrain: "marble", q: 1, r: 2 },
  { name: "Бучим", terrain: "ore", q: 2, r: 2 },
  { name: "Струмичко", terrain: "wheat", q: 3, r: 2 },
  { name: "Охридско Езеро", terrain: "lake", q: -1, r: 3 },
  { name: "Пелагонија", terrain: "wheat", q: 0, r: 3 },
  { name: "Мариово", terrain: "marble", q: 1, r: 3 },
  { name: "Кожув", terrain: "wood", q: 2, r: 3 },
  { name: "Дојранско Езеро", terrain: "lake", q: 3, r: 3 },
  { name: "Преспанско Езеро", terrain: "lake", q: -1, r: 4 },
];

/** A corner of Полиња, where buildings go: "x,y" on an integer grid shared by all Полиња. */
export type Corner = string;
/** An edge between two corners, where a Пат goes: its two corners, sorted, joined by "|". */
export type Edge = string;
export type Side = "NE" | "E" | "SE" | "SW" | "W" | "NW";

// Corner offsets from the centre of a Поле, clockwise from the top: N, NE, SE, S, SW, NW.
const cornerOffsets = [[0, -2], [1, -1], [1, 1], [0, 2], [-1, 1], [-1, -1]] as const;
// Side i runs from corner i to corner i + 1.
const sides: readonly Side[] = ["NE", "E", "SE", "SW", "W", "NW"];

export function hexCorners(hex: Hex): Corner[] {
  const x = 2 * hex.q + hex.r;
  const y = 3 * hex.r;
  return cornerOffsets.map(([dx, dy]) => `${x + dx},${y + dy}`);
}

/** The six edges of a Поле, in the order NE, E, SE, SW, W, NW. */
export function hexEdges(hex: Hex): Edge[] {
  const ends = hexCorners(hex);
  return ends.map((corner, i) => [corner, ends[(i + 1) % 6]!].sort().join("|"));
}

export const edgeCorners = (edge: Edge) => edge.split("|") as [Corner, Corner];

export const corners: readonly Corner[] = [...new Set(hexes.flatMap(hexCorners))];
export const edges: readonly Edge[] = [...new Set(hexes.flatMap(hexEdges))];

/** A Премин: both corners of its edge trade 2:1 in `resource`, or 3:1 in any when "any". */
export type Port = { readonly name: string; readonly resource: Resource | "any"; readonly edge: Edge };

const port = (name: string, resource: Port["resource"], hexName: string, side: Side): Port => ({
  name,
  resource,
  edge: hexEdges(hexes.find((hex) => hex.name === hexName)!)[sides.indexOf(side)]!,
});

export const ports: readonly Port[] = [
  port("Блато", "marble", "Горна Бањица", "W"),
  port("Блаце", "wool", "Шар Планина", "NE"),
  port("Табановце", "any", "Кумановско", "NE"),
  port("Деве Баир", "ore", "Саса", "NE"),
  port("Делчево", "wood", "Малешево", "NE"),
  port("Ново Село", "any", "Струмичко", "E"),
  port("Богородица", "any", "Кожув", "SE"),
  port("Меџитлија", "wheat", "Пелагонија", "SE"),
  port("Ќафасан", "any", "Маврово", "SW"),
];

/** How many cards the bank takes for one: 2 at a Премин for one resource, 3 at a Премин for any, 4 on the Бит Пазар (no `port`). */
export const tradeRate = (port?: Port) => (!port ? 4 : port.resource === "any" ? 3 : 2);

/** Random numbers in [0, 1), like Math.random. */
export type Rng = () => number;

const tokens = [2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12];
const producing = hexes.filter((hex) => hex.terrain !== "lake");
const neighbourOffsets = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]] as const;
const isSixOrEight = (n: number | undefined) => n === 6 || n === 8;

/** Shuffles the number tokens onto the producing Полиња, keyed by name; re-deals until no two 6s/8s are neighbours. */
export function dealNumbers(rng: Rng): Record<string, number> {
  for (;;) {
    const deck = [...tokens];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [deck[i], deck[j]] = [deck[j]!, deck[i]!];
    }
    const tokenAt = new Map(producing.map((hex, i) => [`${hex.q},${hex.r}`, deck[i]]));
    const clash = producing.some(
      (hex, i) =>
        isSixOrEight(deck[i]) &&
        neighbourOffsets.some(([dq, dr]) => isSixOrEight(tokenAt.get(`${hex.q + dq},${hex.r + dr}`))),
    );
    if (!clash) return Object.fromEntries(producing.map((hex, i) => [hex.name, deck[i]!]));
  }
}
