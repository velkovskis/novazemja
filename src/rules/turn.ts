import { checkWin, updateLongestRoad } from "./awards";
import { edgeCorners, edges, hexCorners, hexes, type Corner, type Edge, type Resource, type Rng } from "./board";
import { checkSettlementSpot, type Game, type Hand } from "./setup";

export type Piece = "road" | "settlement" | "city";

export const costs: Record<Piece, Partial<Hand>> = {
  road: { wood: 1, marble: 1 },
  settlement: { wood: 1, marble: 1, wool: 1, wheat: 1 },
  city: { wheat: 2, ore: 3 },
};
/** How many of each piece a player owns. */
export const pieces: Record<Piece, number> = { road: 15, settlement: 5, city: 4 };
/** Where the pieces stand: all that placement checks look at. */
export type Pieces = Pick<Game, "settlements" | "cities" | "roads">;

const count = (hand: Partial<Hand>) => Object.values(hand).reduce((n, k) => n + k, 0);

/** One line of the production log: „Пелагонија: Ана +1 пченица“. */
export type Production = { hex: string; player: number; resource: Resource; amount: number };

/** `player` rolled `dice` (the server rolls them). Returns what each Поле paid. Throws if the move is illegal. */
export function roll(game: Game, player: number, dice: [number, number]): Production[] {
  if (game.phase !== "roll") throw new Error("Not the time to roll");
  if (player !== game.current) throw new Error("Not your turn");
  const total = dice[0] + dice[1];
  game.rolled = true;
  if (total === 7) {
    // Everyone over 7 cards discards half, rounded down; the game waits for each of them.
    game.toDiscard = game.hands.map((hand) => (count(hand) > 7 ? Math.floor(count(hand) / 2) : 0));
    game.phase = game.toDiscard.some(Boolean) ? "discard" : "storm";
    return [];
  }
  game.phase = "build";

  const owed: Production[] = [];
  for (const hex of hexes) {
    if (hex.terrain === "lake" || hex.name === game.storm || game.numbers[hex.name] !== total) continue;
    for (const corner of hexCorners(hex)) {
      const settlement = game.settlements[corner];
      const city = game.cities[corner];
      if (settlement !== undefined) owed.push({ hex: hex.name, player: settlement, resource: hex.terrain, amount: 1 });
      if (city !== undefined) owed.push({ hex: hex.name, player: city, resource: hex.terrain, amount: 2 });
    }
  }
  // Bank supply is what the hands don't hold. Short on a resource: one player owed gets what remains, several get none.
  const left: Partial<Record<Resource, number>> = {};
  for (const resource of new Set(owed.map((p) => p.resource))) {
    const due = owed.filter((p) => p.resource === resource);
    const bank = 19 - game.hands.reduce((n, hand) => n + hand[resource], 0);
    const short = due.reduce((n, p) => n + p.amount, 0) > bank;
    left[resource] = short && new Set(due.map((p) => p.player)).size > 1 ? 0 : bank;
  }
  return owed.flatMap(({ hex, player, resource, amount }) => {
    const paid = Math.min(amount, left[resource]!);
    if (!paid) return [];
    left[resource]! -= paid;
    game.hands[player]![resource] += paid;
    return [{ hex, player, resource, amount: paid }];
  });
}

/** After a 7, `player` gives back `cards` to the bank. Throws if the move is illegal. */
export function discard(game: Game, player: number, cards: Partial<Hand>): void {
  if (game.phase !== "discard") throw new Error("Not the time to discard");
  const owed = game.toDiscard[player];
  if (!owed) throw new Error("Nothing to discard");
  const hand = game.hands[player]!;
  const given = Object.entries(cards) as [Resource, number][];
  if (given.some(([resource, n]) => !Object.hasOwn(hand, resource) || !Number.isInteger(n) || n < 0 || n > hand[resource])) {
    throw new Error("You don't have those cards");
  }
  if (count(cards) !== owed) throw new Error(`Discard exactly ${owed}`);

  for (const [resource, n] of given) hand[resource] -= n;
  game.toDiscard[player] = 0;
  if (!game.toDiscard.some(Boolean)) game.phase = "storm";
}

/**
 * After a 7 or a Сонце, `player` moves the Невреме to another Поле and takes one random card from `from`,
 * who must be another player with a building there (or undefined when there is none). Throws if the move is illegal.
 */
export function moveStorm(game: Game, player: number, hexName: string, from: number | undefined, rng: Rng): void {
  if (game.phase !== "storm") throw new Error("Not the time to move the Невреме");
  if (player !== game.current) throw new Error("Not your turn");
  const hex = hexes.find((h) => h.name === hexName);
  if (!hex) throw new Error("Not on the map");
  if (hexName === game.storm) throw new Error("Move the Невреме to another Поле");
  const there = new Set(hexCorners(hex).map((corner) => game.settlements[corner] ?? game.cities[corner]));
  there.delete(undefined);
  there.delete(player);
  if (there.size ? !there.has(from) : from !== undefined) throw new Error("Take a card from a player on that Поле");

  game.storm = hexName;
  game.phase = game.rolled ? "build" : "roll";
  if (from === undefined) return;
  const cards = Object.entries(game.hands[from]!).flatMap(([resource, n]) => Array<Resource>(n).fill(resource as Resource));
  if (!cards.length) return;
  const taken = cards[Math.floor(rng() * cards.length)]!;
  game.hands[from]![taken]--;
  game.hands[player]![taken]++;
}

const owned = (board: Record<string, number>, player: number) => Object.values(board).filter((owner) => owner === player).length;
const ownRoadAt = (game: Pieces, player: number, corner: Corner) =>
  Object.entries(game.roads).some(([edge, owner]) => owner === player && edgeCorners(edge).includes(corner));

/** Throws unless `player` may put a Пат on `edge`, cost aside. */
export function checkRoad(game: Pieces, player: number, edge: Edge): void {
  if (owned(game.roads, player) >= pieces.road) throw new Error("No pieces left");
  if (!edges.includes(edge)) throw new Error("Not on the map");
  if (edge in game.roads) throw new Error("Taken");
  // A Пат leads on from your building, or from your Пат unless someone else's building sits between.
  const connected = edgeCorners(edge).some((corner) => {
    const owner = game.settlements[corner] ?? game.cities[corner];
    return owner === player || (owner === undefined && ownRoadAt(game, player, corner));
  });
  if (!connected) throw new Error("Not connected to your Пат");
}

/** Throws unless `player` may put `piece` on `at` (an edge for a Пат, a corner for a Село or Град), cost and turn aside. */
export function checkPlacement(game: Pieces, player: number, piece: Piece, at: Corner | Edge): void {
  if (!Object.hasOwn(pieces, piece)) throw new Error("No such piece");
  if (piece === "road") return checkRoad(game, player, at);
  if (owned(piece === "settlement" ? game.settlements : game.cities, player) >= pieces[piece]) throw new Error("No pieces left");
  if (piece === "settlement") {
    checkSettlementSpot(game, at);
    if (!ownRoadAt(game, player, at)) throw new Error("Not connected to your Пат");
  } else if (game.settlements[at] !== player) throw new Error("Upgrade your own Село");
}

/** `player` builds `piece` on `at`: an edge for a Пат, a corner for a Село or Град. Throws if the move is illegal. */
export function build(game: Game, player: number, piece: Piece, at: Corner | Edge): void {
  if (game.phase !== "build") throw new Error("Not the time to build");
  if (player !== game.current) throw new Error("Not your turn");
  checkPlacement(game, player, piece, at);
  const placed = { road: game.roads, settlement: game.settlements, city: game.cities }[piece];

  const hand = game.hands[player]!;
  const cost = Object.entries(costs[piece]) as [Resource, number][];
  if (cost.some(([resource, n]) => hand[resource] < n)) throw new Error("Not enough cards");
  for (const [resource, n] of cost) hand[resource] -= n;
  if (piece === "city") delete game.settlements[at];
  placed[at] = player;
  // A new Пат can lengthen a line; a new Село can break someone else's.
  if (piece !== "city") updateLongestRoad(game);
  checkWin(game);
}

/** `player` passes the dice to the next player. Throws if the move is illegal. */
export function endTurn(game: Game, player: number): void {
  if (game.phase !== "build") throw new Error("Not the time to end the turn");
  if (player !== game.current) throw new Error("Not your turn");
  game.current = (player + 1) % game.hands.length;
  game.phase = "roll";
  delete game.offer;
  game.rolled = false;
  game.bought = [];
  game.devCardPlayed = false;
  // Someone else's Село can hand this player Најдолг пат on another turn; they win when their turn comes.
  checkWin(game);
}
