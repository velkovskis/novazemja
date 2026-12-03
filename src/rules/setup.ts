import { corners, edgeCorners, edges, hexCorners, hexes, type Corner, type Edge, type Resource } from "./board";
import type { Offer } from "./trade";
import type { Production } from "./turn";

export type Hand = Record<Resource, number>;

/** How many of `resource` the bank holds: 19 of each, less what the hands hold. */
export const bankSupply = (game: Pick<Game, "hands">, resource: Resource) => 19 - game.hands.reduce((n, hand) => n + hand[resource], 0);

/** How many pieces on `board` (Села, Градови or Пат, by place) belong to `player`. */
export const owned = (board: Record<string, number>, player: number) => Object.values(board).filter((owner) => owner === player).length;

/** The cards `hand` lacks to pay `cards`; empty when it has them all. */
export function lacking(hand: Hand, cards: Partial<Hand>): Partial<Hand> {
  const short: Partial<Hand> = {};
  for (const [resource, n] of Object.entries(cards) as [Resource, number][]) {
    if (hand[resource] < n) short[resource] = n - hand[resource];
  }
  return short;
}

/** The 5 Знаменитости, each a real landmark, by name (as in `victoryPointFacts`). */
export const victoryPointCards = ["Самуилова тврдина", "Стоби", "Кокино", "Маркови Кули", "Камен мост"] as const;
export type VictoryPointCard = (typeof victoryPointCards)[number];

/** A Развојна карта: Сонце, Патна екипа, Берба, Откуп, or a Знаменитост, which is its landmark's name. */
export type DevCard = "knight" | "roadBuilding" | "yearOfPlenty" | "monopoly" | VictoryPointCard;

export const isVictoryPointCard = (card: DevCard): card is VictoryPointCard => (victoryPointCards as readonly string[]).includes(card);

/** Plain JSON so the server can store it as is. Players are 0..N-1. */
export type Game = {
  /**
   * "roll" → "build" → next player's "roll"; a 7 goes "roll" → "discard" (if anyone must) → "storm" → "build".
   * A Сонце goes to "storm", then back to "roll" or "build".
   */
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
  /** Whether the current player has rolled this turn. */
  rolled: boolean;
  /** The Развојни карти not yet bought, drawn at random (as good as a shuffled deck). Hidden from everyone. */
  deck: DevCard[];
  /** Each player's unplayed Развојни карти, Знаменитости included. Hidden from the others until the game ends. */
  devCards: DevCard[][];
  /** The cards the current player bought this turn: they can't be played until a later turn. */
  bought: DevCard[];
  /** Whether the current player has played a Развојна карта this turn. */
  devCardPlayed: boolean;
  /** How many Сонце each player has played. */
  knights: number[];
  /** Who holds Најдолг пат, if anyone. */
  longestRoad: number | null;
  /** Who holds Сончева страна, if anyone. */
  largestArmy: number | null;
  /** The current player's open trade offer, if any. */
  offer?: Offer;
};

const deck: readonly DevCard[] = [
  ...Array<DevCard>(14).fill("knight"),
  ...victoryPointCards,
  ...Array<DevCard>(2).fill("roadBuilding"),
  ...Array<DevCard>(2).fill("yearOfPlenty"),
  ...Array<DevCard>(2).fill("monopoly"),
];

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
    rolled: false,
    deck: [...deck],
    devCards: Array.from({ length: players }, () => []),
    bought: [],
    devCardPlayed: false,
    knights: Array<number>(players).fill(0),
    longestRoad: null,
    largestArmy: null,
  };
}

/** Throws unless a Село may go on `corner`: on the map, with it and every corner one edge away empty. */
export function checkSettlementSpot(game: Pick<Game, "settlements" | "cities">, corner: Corner): void {
  if (!corners.includes(corner)) throw new Error("Not on the map");
  const near = edges.flatMap((edge) => {
    const [a, b] = edgeCorners(edge);
    return a === corner ? [b] : b === corner ? [a] : [];
  });
  if ([corner, ...near].some((c) => c in game.settlements || c in game.cities)) throw new Error("Too close to a building");
}

/**
 * A setup turn: `player` places one Село and one Пат touching it. Throws if the move is illegal.
 * Returns what each Поле paid: nothing for a first Село, a card per producing Поле for a second.
 */
export function placeSetup(game: Game, player: number, settlement: Corner, road: Edge): Production[] {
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
  const paid: Production[] = [];
  if (placed >= n) {
    for (const hex of hexes) {
      if (hex.terrain === "lake" || !hexCorners(hex).includes(settlement)) continue;
      game.hands[player]![hex.terrain]++;
      paid.push({ hex: hex.name, player, resource: hex.terrain, amount: 1 });
    }
  }

  const next = placed + 1;
  if (next === 2 * n) game.phase = "roll";
  game.current = next < n ? next : next < 2 * n ? 2 * n - 1 - next : 0;
  return paid;
}
