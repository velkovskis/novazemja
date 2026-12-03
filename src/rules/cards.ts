import type { Resource, Rng } from "./board";
import type { DevCard, Game } from "./setup";

/** `player` buys a Развојна карта for руда + волна + пченица and gets a random one from the deck. Throws if the move is illegal. */
export function buyDevCard(game: Game, player: number, rng: Rng): DevCard {
  if (game.phase !== "build") throw new Error("Not the time to buy");
  if (player !== game.current) throw new Error("Not your turn");
  if (!game.deck.length) throw new Error("No cards left");
  const hand = game.hands[player]!;
  if (!hand.ore || !hand.wool || !hand.wheat) throw new Error("Not enough cards");

  hand.ore--;
  hand.wool--;
  hand.wheat--;
  const [card] = game.deck.splice(Math.floor(rng() * game.deck.length), 1) as [DevCard];
  game.devCards[player]!.push(card);
  game.bought.push(card);
  return card;
}

/** Checks `player` may play `card` now and takes it from their hand. A Сонце may come before rolling; the rest after. */
function play(game: Game, player: number, card: Exclude<DevCard, "victoryPoint">): void {
  if (game.phase !== "build" && !(card === "knight" && game.phase === "roll")) throw new Error("Not the time to play that card");
  if (player !== game.current) throw new Error("Not your turn");
  if (game.devCardPlayed) throw new Error("One Развојна карта per turn");
  const held = game.devCards[player]!;
  const count = (cards: DevCard[]) => cards.filter((c) => c === card).length;
  if (!count(held)) throw new Error("You don't have that card");
  if (count(held) === count(game.bought)) throw new Error("Bought this turn");

  held.splice(held.indexOf(card), 1);
  game.devCardPlayed = true;
}

/** `player` plays a Сонце: they move the Невреме and take a card next, as on a 7, but nobody discards. Throws if the move is illegal. */
export function playKnight(game: Game, player: number): void {
  play(game, player, "knight");
  game.knights[player]!++;
  game.phase = "storm";
}

/** `player` plays a Берба and takes any 2 resources from the bank. Throws if the move is illegal. */
export function playYearOfPlenty(game: Game, player: number, resources: [Resource, Resource]): void {
  for (const resource of new Set(resources)) {
    if (!Object.hasOwn(game.hands[game.current]!, resource)) throw new Error("No such resource");
    const bank = 19 - game.hands.reduce((n, h) => n + h[resource], 0);
    if (bank < resources.filter((r) => r === resource).length) throw new Error("The bank is out of that");
  }
  play(game, player, "yearOfPlenty");
  for (const resource of resources) game.hands[player]![resource]++;
}

/** `player` plays an Откуп: every other player hands over all their cards of `resource`. Throws if the move is illegal. */
export function playMonopoly(game: Game, player: number, resource: Resource): void {
  if (!Object.hasOwn(game.hands[game.current]!, resource)) throw new Error("No such resource");
  play(game, player, "monopoly");
  const hand = game.hands[player]!;
  for (const other of game.hands) {
    if (other === hand) continue;
    hand[resource] += other[resource];
    other[resource] = 0;
  }
}
