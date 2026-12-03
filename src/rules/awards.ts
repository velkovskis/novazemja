import { edgeCorners, type Corner, type Edge } from "./board";
import type { Game } from "./setup";

/** `player`'s longest unbroken line of Пат: no Пат used twice, never through another player's building. */
export function roadLength(game: Game, player: number): number {
  const mine = Object.keys(game.roads).filter((edge) => game.roads[edge] === player);
  const used = new Set<Edge>();
  let best = 0;
  const walk = (at: Corner) => {
    best = Math.max(best, used.size);
    const owner = game.settlements[at] ?? game.cities[at];
    if (used.size && owner !== undefined && owner !== player) return;
    for (const edge of mine) {
      const [a, b] = edgeCorners(edge);
      if (used.has(edge) || (a !== at && b !== at)) continue;
      used.add(edge);
      walk(a === at ? b : a);
      used.delete(edge);
    }
  };
  for (const edge of mine) for (const corner of edgeCorners(edge)) walk(corner);
  return best;
}

/**
 * Re-awards Најдолг пат after a Пат or Село is placed. It needs a line of at least 5. The holder keeps it while
 * among the longest; otherwise it goes to the one player with the longest line, or to nobody if several tie.
 */
export function updateLongestRoad(game: Game): void {
  const lengths = game.hands.map((_, player) => roadLength(game, player));
  const longest = Math.max(...lengths);
  const holder = game.longestRoad;
  if (longest < 5) game.longestRoad = null;
  else if (holder === null || lengths[holder] !== longest) {
    const leaders = lengths.flatMap((n, player) => (n === longest ? [player] : []));
    game.longestRoad = leaders.length === 1 ? leaders[0]! : null;
  }
}

/** Re-awards Сончева страна after `player` plays a Сонце: at least 3, and strictly more than the holder. */
export function updateLargestArmy(game: Game, player: number): void {
  const holder = game.largestArmy;
  if (game.knights[player]! >= 3 && (holder === null || game.knights[player]! > game.knights[holder]!)) game.largestArmy = player;
}

/** `player`'s points, hidden Знаменитости included: 1 per Село, 2 per Град, 1 per Знаменитост, 2 per award. */
export function points(game: Game, player: number): number {
  const owned = (board: Record<string, number>) => Object.values(board).filter((owner) => owner === player).length;
  return (
    owned(game.settlements) +
    2 * owned(game.cities) +
    game.devCards[player]!.filter((card) => card === "victoryPoint").length +
    (game.longestRoad === player ? 2 : 0) +
    (game.largestArmy === player ? 2 : 0)
  );
}

/** Ends the game if the player whose turn it is has 10 points: only they can win, and at once. */
export function checkWin(game: Game): void {
  if (points(game, game.current) >= 10) game.phase = "over";
}
