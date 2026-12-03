import { perPlayerSecrets, type GameView } from "../protocol";
import type { Game } from "../rules/setup";

/** How many cards a secret holds: the length of a list, or the sum of a record of counts. */
function count(secret: unknown): number {
  if (Array.isArray(secret)) return secret.length;
  return Object.values(secret as Record<string, number>).reduce((n, k) => n + k, 0);
}

/** `game` as `seat` may see it: other players' secrets as counts, until the game is over. */
export function gameView(game: Game, seat: number): GameView {
  if (game.phase === "over") return game;
  const view: Record<string, unknown> = { ...game };
  for (const key of perPlayerSecrets) {
    view[key] = (game[key] as unknown[]).map((secret, player) => (player === seat ? secret : count(secret)));
  }
  view.deck = game.deck.length;
  return view as GameView;
}
