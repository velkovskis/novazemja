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

/** Whether `cards` names only real resources, each a whole number of at least 0. */
const isCards = (game: Game, cards: Partial<Hand>) =>
  entries(cards).every(([resource, n]) => Object.hasOwn(game.hands[0]!, resource) && Number.isInteger(n) && n >= 0);

function checkTradeTime(game: Game, player: number): void {
  if (game.phase !== "build") throw new Error("Not the time to trade");
  if (player !== game.current) throw new Error("Not your turn");
}

function openOffer(game: Game): Offer {
  if (!game.offer) throw new Error("No open offer");
  return game.offer;
}

/** The current player offers `give` for `get` to all other players, replacing any open offer. Throws if the move is illegal. */
export function offerTrade(game: Game, player: number, give: Partial<Hand>, get: Partial<Hand>): void {
  checkTradeTime(game, player);
  if (!isCards(game, give) || !canPay(game.hands[player]!, give)) throw new Error("You don't have those cards");
  if (!isCards(game, get)) throw new Error("Ask for real cards");
  const giving = entries(give).filter(([, n]) => n > 0);
  const getting = entries(get).filter(([, n]) => n > 0);
  if (!giving.length || !getting.length) throw new Error("Both sides must give something");
  if (giving.some(([resource]) => getting.some(([r]) => r === resource))) throw new Error("Trade different resources");
  game.offer = { give: Object.fromEntries(giving), get: Object.fromEntries(getting), accepted: [], declined: [] };
}

/** Another player accepts or declines the open offer; they may change their answer until the trade is made. Throws if the move is illegal. */
export function answerOffer(game: Game, player: number, accept: boolean): void {
  const offer = openOffer(game);
  const hand = game.hands[player];
  if (!hand) throw new Error("Not in this game");
  if (player === game.current) throw new Error("You made this offer");
  if (accept && !canPay(hand, offer.get)) throw new Error("You don't have those cards");
  offer.accepted = offer.accepted.filter((p) => p !== player);
  offer.declined = offer.declined.filter((p) => p !== player);
  (accept ? offer.accepted : offer.declined).push(player);
}

/** The current player trades with `partner`, who accepted the open offer. Throws if the move is illegal. */
export function closeTrade(game: Game, player: number, partner: number): void {
  checkTradeTime(game, player);
  const offer = openOffer(game);
  if (!offer.accepted.includes(partner)) throw new Error("That player did not accept");
  const mine = game.hands[player]!;
  const theirs = game.hands[partner]!;
  if (!canPay(mine, offer.give)) throw new Error("You no longer have those cards");
  if (!canPay(theirs, offer.get)) throw new Error("That player no longer has those cards");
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
