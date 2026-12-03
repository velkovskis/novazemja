import { corners, edgeCorners, edges, hexCorners, hexes, type Corner, type Edge, type Resource } from "../../rules/board";
import { checkSettlementSpot, type Hand } from "../../rules/setup";
import { checkPlacement, costs, type Piece, type Pieces } from "../../rules/turn";

/** Whether `check` (a rules check that throws) lets the move through. */
function allowed(check: () => void): boolean {
  try {
    check();
    return true;
  } catch {
    return false;
  }
}

/** Corners where a setup Село may go. */
export const setupCorners = (game: Pieces): Corner[] => corners.filter((corner) => allowed(() => checkSettlementSpot(game, corner)));

/** Free edges touching `settlement`, for its setup Пат. */
export const setupRoads = (game: Pieces, settlement: Corner): Edge[] =>
  edges.filter((edge) => !(edge in game.roads) && edgeCorners(edge).includes(settlement));

/** Where `player` may put `piece`, cards aside: edges for a Пат, corners for a Село or Град. */
export const buildSpots = (game: Pieces, player: number, piece: Piece): string[] =>
  (piece === "road" ? edges : corners).filter((at) => allowed(() => checkPlacement(game, player, piece, at)));

/** The cards `hand` lacks to pay for `piece`; empty when it can. */
export function shortOf(hand: Hand, piece: Piece): Partial<Hand> {
  const short: Partial<Hand> = {};
  for (const [resource, n] of Object.entries(costs[piece]) as [Resource, number][]) {
    if (hand[resource] < n) short[resource] = n - hand[resource];
  }
  return short;
}

/** The other players with a Село or Град on the Поле `hexName`, whom the Невреме could take a card from. */
export function stormVictims(game: Pieces, player: number, hexName: string): number[] {
  const hex = hexes.find((h) => h.name === hexName)!;
  const owners = hexCorners(hex).map((corner) => game.settlements[corner] ?? game.cities[corner]);
  return [...new Set(owners)].filter((owner): owner is number => owner !== undefined && owner !== player).sort();
}

/** The resource that moved between two of a player's hands around a steal: their only count that changed. */
export const cardTaken = (before: Hand, after: Hand): Resource | undefined =>
  (Object.keys(after) as Resource[]).find((resource) => before[resource] !== after[resource]);
