import type { AwardChange, Intent, LogEntry } from "../protocol";
import { resources, type Rng } from "../rules/board";
import { placeSetup, type Game, type Hand } from "../rules/setup";
import { build, discard, endTurn, moveStorm, roll } from "../rules/turn";
import { answerOffer, bankTrade, closeTrade, offerTrade } from "../rules/trade";
import { buyDevCard, playKnight, playMonopoly, playRoadBuilding, playYearOfPlenty } from "../rules/cards";

/** What a rules call adds to the log besides who did what. */
type Outcome = Omit<LogEntry, "player" | "intent">;
type Handler<T extends Intent["type"]> = (game: Game, player: number, intent: Extract<Intent, { type: T }>, rng: Rng) => Outcome | void;

const die = (rng: Rng) => 1 + Math.floor(rng() * 6);

/** One rules call per intent type. A new kind of intent is a new `Intent` member and one entry here. */
const handlers: { [T in Intent["type"]]: Handler<T> } = {
  placeSetup: (game, player, { settlement, road }) => {
    const production = placeSetup(game, player, settlement, road);
    if (production.length) return { production };
  },
  roll: (game, player, _, rng) => {
    const dice: [number, number] = [die(rng), die(rng)];
    return { dice, production: roll(game, player, dice) };
  },
  discard: (game, player, { cards }) => discard(game, player, cards),
  moveStorm: (game, player, { hex, from }, rng) => moveStorm(game, player, hex, from, rng),
  build: (game, player, { piece, at }) => build(game, player, piece, at),
  endTurn: (game, player) => endTurn(game, player),
  offerTrade: (game, player, { give, get }) => offerTrade(game, player, give, get),
  answerOffer: (game, player, { accept }) => answerOffer(game, player, accept === true),
  // The offer was public; the log keeps what changed hands, since closing the trade deletes it.
  closeTrade: (game, player, { partner }) => {
    const offer = game.offer;
    closeTrade(game, player, partner);
    return { trade: { give: offer!.give, get: offer!.get } };
  },
  bankTrade: (game, player, { give, get, port }) => bankTrade(game, player, give, get, port),
  // The card drawn stays out of the log: only the buyer sees it, in their view.
  buyDevCard: (game, player, _, rng) => void buyDevCard(game, player, rng),
  playDevCard: (game, player, intent) => {
    switch (intent.card) {
      case "knight":
        return playKnight(game, player);
      case "roadBuilding":
        return playRoadBuilding(game, player, intent.roads);
      case "yearOfPlenty":
        return playYearOfPlenty(game, player, intent.resources);
      case "monopoly":
        return playMonopoly(game, player, intent.resource);
      default:
        throw new Error("Unknown card");
    }
  },
};

/** Only the cards named, as plain counts: the rules have checked them by now. */
const cardsOf = (cards: Partial<Hand>): Partial<Hand> =>
  Object.fromEntries(resources.flatMap((resource) => (Object.hasOwn(cards, resource) ? [[resource, cards[resource]]] : [])));

/**
 * The intent as the log keeps it, built after the rules accepted it from the fields they checked only:
 * the log goes to every player, so nothing else the client sent (odd values, extra fields) may ride along.
 */
const logged: { [T in Intent["type"]]: (intent: Extract<Intent, { type: T }>) => Extract<Intent, { type: T }> } = {
  placeSetup: ({ settlement, road }) => ({ type: "placeSetup", settlement, road }),
  roll: () => ({ type: "roll" }),
  discard: ({ cards }) => ({ type: "discard", cards: cardsOf(cards) }),
  moveStorm: ({ hex, from }) => ({ type: "moveStorm", hex, ...(from !== undefined && { from }) }),
  build: ({ piece, at }) => ({ type: "build", piece, at }),
  endTurn: () => ({ type: "endTurn" }),
  offerTrade: ({ give, get }) => ({ type: "offerTrade", give: cardsOf(give), get: cardsOf(get) }),
  answerOffer: ({ accept }) => ({ type: "answerOffer", accept: accept === true }),
  closeTrade: ({ partner }) => ({ type: "closeTrade", partner }),
  bankTrade: ({ give, get, port }) => ({ type: "bankTrade", give, get, ...(port !== undefined && { port }) }),
  buyDevCard: () => ({ type: "buyDevCard" }),
  playDevCard: (intent) => {
    switch (intent.card) {
      case "knight":
        return { type: "playDevCard", card: "knight" };
      case "roadBuilding":
        return { type: "playDevCard", card: "roadBuilding", roads: [...intent.roads] };
      case "yearOfPlenty":
        return { type: "playDevCard", card: "yearOfPlenty", resources: [intent.resources[0], intent.resources[1]] };
      case "monopoly":
        return { type: "playDevCard", card: "monopoly", resource: intent.resource };
    }
  },
};

/**
 * Applies `intent` by `player` and returns the game after it with its log entry, which says when an award changed hands.
 * Throws if the rules refuse it; `game` itself is never changed.
 */
export function applyIntent(game: Game, player: number, intent: Intent, rng: Rng): { game: Game; entry: LogEntry } {
  if (typeof intent !== "object" || intent === null || !Object.hasOwn(handlers, intent.type)) throw new Error("Unknown intent");
  const next = structuredClone(game);
  const handler = handlers[intent.type] as Handler<Intent["type"]>;
  const outcome = handler(next, player, intent, rng);
  const log = logged[intent.type] as (intent: Intent) => Intent;
  const entry: LogEntry = { player, intent: log(intent), ...outcome };
  const awards = (["longestRoad", "largestArmy"] as const).flatMap((award): AwardChange[] =>
    game[award] === next[award] ? [] : [{ award, from: game[award], to: next[award] }],
  );
  if (awards.length) entry.awards = awards;
  return { game: next, entry };
}
