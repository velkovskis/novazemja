import type { GameView } from "../../../protocol";
import type { Edge, Resource } from "../../../rules/board";
import { isLandmark, type DevCard, type Hand, type Landmark } from "../../../rules/setup";
import { buildSpots } from "../moves";

/** A Развојна карта that is played (a Знаменитост never is: it counts by itself). */
export type PlayCard = Exclude<DevCard, Landmark>;

/** The kinds a player plays, in the order their hand shows them. */
export const playCards: readonly PlayCard[] = ["knight", "roadBuilding", "yearOfPlenty", "monopoly"];

/** The price of a Развојна карта. */
export const devCardCost: Partial<Hand> = { ore: 1, wool: 1, wheat: 1 };

/** One kind in the hand: how many, how many of those were bought this turn, and whether one may be played now (or why not). */
export type CardRow = { card: PlayCard; count: number; fresh: number; playable: boolean; why?: string };

/**
 * `seat`'s unplayed cards by kind, their Знаменитости, and `note` when no card can be played now for a reason
 * that holds for all of them. A card bought this turn waits for a later turn; before rolling only a Сонце plays.
 */
export function devCardHand(game: GameView, seat: number): { cards: CardRow[]; landmarks: Landmark[]; note?: string } {
  const held = game.devCards[seat] as DevCard[];
  const bought = game.current === seat ? (game.bought as DevCard[]) : [];
  let note: string | undefined;
  if (game.current !== seat) note = "Картите се играат кога си на ред.";
  else if (game.devCardPlayed) note = "Веќе одигра карта во овој потег.";
  const open = note === undefined && (game.phase === "build" || game.phase === "roll");

  const cards = playCards.flatMap((card): CardRow[] => {
    const count = held.filter((c) => c === card).length;
    if (!count) return [];
    const fresh = bought.filter((c) => c === card).length;
    let why: string | undefined;
    if (fresh === count) why = "Купена сега: се игра од следниот потег.";
    else if (game.phase === "roll" && card !== "knight") why = "Се игра откако ќе фрлиш.";
    else if (card === "roadBuilding" && open && !roadBuildingSpots(game, seat, []).length) why = "Нема каде да изградиш Пат.";
    const playable = open && why === undefined;
    return [{ card, count, fresh, playable, ...(open && why && { why }) }];
  });
  return { cards, landmarks: held.filter(isLandmark), ...(note && { note }) };
}

/** Edges where `seat`'s next free Пат from a Патна екипа may go, after the ones already `picked`. */
export function roadBuildingSpots(game: GameView, seat: number, picked: readonly Edge[]): Edge[] {
  const roads = { ...game.roads };
  for (const edge of picked) roads[edge] = seat;
  return buildSpots({ ...game, roads }, seat, "road");
}

/** Why `hand` can't buy a Развојна карта: the cards it still lacks, or an empty deck. Undefined when it can. */
export function buyBlock(game: GameView, hand: Hand): { short: Partial<Hand> } | { empty: true } | undefined {
  if (game.deck === 0) return { empty: true };
  const short: Partial<Hand> = {};
  for (const [resource, n] of Object.entries(devCardCost) as [Resource, number][]) {
    if (hand[resource] < n) short[resource] = n - hand[resource];
  }
  return Object.keys(short).length ? { short } : undefined;
}
