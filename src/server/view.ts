import { perPlayerSecrets, type GameView } from "../protocol";
import { points } from "../rules/awards";
import { isVictoryPointCard, type Game } from "../rules/setup";

/** How many cards a secret holds: the length of a list, or the sum of a record of counts. */
function count(secret: unknown): number {
  if (Array.isArray(secret)) return secret.length;
  return Object.values(secret as Record<string, number>).reduce((n, k) => n + k, 0);
}

/** `game` as `seat` may see it: other players' secrets as counts and their points without hidden Знаменитости, until the game is over. */
export function gameView(game: Game, seat: number): GameView {
  const score = game.hands.map((_, player) => points(game, player));
  if (game.phase === "over") return { ...game, points: score };
  const view: Record<string, unknown> = { ...game };
  for (const key of perPlayerSecrets) {
    view[key] = (game[key] as unknown[]).map((secret, player) => (player === seat ? secret : count(secret)));
  }
  view.deck = game.deck.length;
  if (seat !== game.current) view.bought = game.bought.length;
  view.points = score.map((n, player) =>
    player === seat ? n : n - game.devCards[player]!.filter(isVictoryPointCard).length,
  );
  return view as GameView;
}
