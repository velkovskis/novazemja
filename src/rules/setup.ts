import { corners, edgeCorners, edges, hexCorners, hexes, type Corner, type Edge, type Resource } from "./board";
import type { Offer } from "./trade";

export type Hand = Record<Resource, number>;

/** Plain JSON so the server can store it as is. Players are 0..N-1. */
export type Game = {
  /** "roll" → "build" → next player's "roll"; a 7 goes "roll" → "discard" (if anyone must) → "storm" → "build". */
  phase: "setup" | "roll" | "discard" | "storm" | "build" | "over";
  /** The player whose move it is; when "over", the winner. */
  current: number;
  hands: Hand[];
  /** Cards each player still has to discard after a 7. */
  toDiscard: number[];
  /** Each producing Поле's number token, by name. */
  numbers: Record<string, number>;
  /** The Поле the Невреме is on, by name. */
  storm: string;
  /** Each Село's owner, by corner. */
  settlements: Record<Corner, number>;
  /** Each Град's owner, by corner. */
  cities: Record<Corner, number>;
  /** Each Пат's owner, by edge. */
  roads: Record<Edge, number>;
  /** The current player's open trade offer, if any. */
  offer?: Offer;
};

export function newGame(players: 3 | 4, numbers: Record<string, number>): Game {
  return {
    phase: "setup",
    current: 0,
    hands: Array.from({ length: players }, () => ({ wood: 0, wool: 0, wheat: 0, marble: 0, ore: 0 })),
    toDiscard: Array<number>(players).fill(0),
    numbers,
    storm: "Охридско Езеро",
    settlements: {},
    cities: {},
    roads: {},
  };
}

/** Throws unless a Село may go on `corner`: on the map, with it and every corner one edge away empty. */
export function checkSettlementSpot(game: Game, corner: Corner): void {
  if (!corners.includes(corner)) throw new Error("Not on the map");
  const near = edges.flatMap((edge) => {
    const [a, b] = edgeCorners(edge);
    return a === corner ? [b] : b === corner ? [a] : [];
  });
  if ([corner, ...near].some((c) => c in game.settlements || c in game.cities)) throw new Error("Too close to a building");
}

/** A setup turn: `player` places one Село and one Пат touching it. Throws if the move is illegal. */
export function placeSetup(game: Game, player: number, settlement: Corner, road: Edge): void {
  if (game.phase !== "setup") throw new Error("Setup is over");
  if (player !== game.current) throw new Error("Not your turn");
  checkSettlementSpot(game, settlement);
  if (!edges.includes(road)) throw new Error("Not on the map");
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
  if (next === 2 * n) game.phase = "roll";
  game.current = next < n ? next : next < 2 * n ? 2 * n - 1 - next : 0;
}
