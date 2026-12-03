import { corners, edgeCorners, edges, hexCorners, hexes, type Corner, type Edge, type Resource } from "./board";

export type Hand = Record<Resource, number>;

/** Plain JSON so the server can store it as is. Players are 0..N-1. */
export type Game = {
  phase: "setup" | "turn";
  /** The player whose move it is. */
  current: number;
  hands: Hand[];
  /** Each Село's owner, by corner. */
  settlements: Record<Corner, number>;
  /** Each Пат's owner, by edge. */
  roads: Record<Edge, number>;
};

export function newGame(players: 3 | 4): Game {
  return {
    phase: "setup",
    current: 0,
    hands: Array.from({ length: players }, () => ({ wood: 0, wool: 0, wheat: 0, marble: 0, ore: 0 })),
    settlements: {},
    roads: {},
  };
}

/** A setup turn: `player` places one Село and one Пат touching it. Throws if the move is illegal. */
export function placeSetup(game: Game, player: number, settlement: Corner, road: Edge): void {
  if (game.phase !== "setup") throw new Error("Setup is over");
  if (player !== game.current) throw new Error("Not your turn");
  if (!corners.includes(settlement) || !edges.includes(road)) throw new Error("Not on the map");
  // Distance rule: the corner and every corner one edge away must be empty.
  const near = edges.flatMap((edge) => {
    const [a, b] = edgeCorners(edge);
    return a === settlement ? [b] : b === settlement ? [a] : [];
  });
  if ([settlement, ...near].some((corner) => corner in game.settlements)) throw new Error("Too close to a building");
  if (!edgeCorners(road).includes(settlement)) throw new Error("The Пат must touch the Село");
  const n = game.hands.length;
  // Placements so far; the order is 0..N-1, then N-1..0.
  const placed = Object.keys(game.settlements).length;

  game.settlements[settlement] = player;
  game.roads[road] = player;
  if (placed >= n) {
    for (const hex of hexes) {
      if (hex.terrain !== "lake" && hexCorners(hex).includes(settlement)) game.hands[player]![hex.terrain]++;
    }
  }

  const next = placed + 1;
  if (next === 2 * n) game.phase = "turn";
  game.current = next < n ? next : next < 2 * n ? 2 * n - 1 - next : 0;
}
