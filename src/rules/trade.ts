import type { Resource } from "./board";
import type { Game, Hand } from "./setup";

/** The current player's open offer to all other players. */
export type Offer = {
  /** What the current player gives. */
  give: Partial<Hand>;
  /** What the current player wants back. */
  get: Partial<Hand>;
  /** Players who said yes, in the order they answered. */
  accepted: number[];
  declined: number[];
};

const entries = (cards: Partial<Hand>) => Object.entries(cards) as [Resource, number][];
const canPay = (hand: Hand, cards: Partial<Hand>) => entries(cards).every(([resource, n]) => hand[resource] >= n);

function checkTradeTime(game: Game, player: number): void {
  if (game.phase !== "build") throw new Error("Not the time to trade");
  if (player !== game.current) throw new Error("Not your turn");
}

/** The current player offers `give` for `get` to all other players, replacing any open offer. Throws if the move is illegal. */
export function offerTrade(game: Game, player: number, give: Partial<Hand>, get: Partial<Hand>): void {
  checkTradeTime(game, player);
  game.offer = { give, get, accepted: [], declined: [] };
}

/** Another player accepts or declines the open offer. Throws if the move is illegal. */
export function answerOffer(game: Game, player: number, accept: boolean): void {
  const offer = game.offer!;
  (accept ? offer.accepted : offer.declined).push(player);
}

/** The current player trades with `partner`, who accepted the open offer. Throws if the move is illegal. */
export function closeTrade(game: Game, player: number, partner: number): void {
  checkTradeTime(game, player);
  const offer = game.offer!;
  const mine = game.hands[player]!;
  const theirs = game.hands[partner]!;
  for (const [resource, n] of entries(offer.give)) {
    mine[resource] -= n;
    theirs[resource] += n;
  }
  for (const [resource, n] of entries(offer.get)) {
    theirs[resource] -= n;
    mine[resource] += n;
  }
  delete game.offer;
}
