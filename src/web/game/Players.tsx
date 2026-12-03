import type { GameView, Seat } from "../../protocol";
import { cardCount } from "./logText";

const pointsWord = (n: number) => (n === 1 ? "поен" : "поени");

/** Everyone's score, cards in hand and presence; the player whose move it is stands out. */
export function Players({ game, players, seat }: { game: GameView; players: readonly Seat[]; seat: number }) {
  return (
    <ol className="players" aria-label="Играчи">
      {players.map((player, i) => {
        const hand = game.hands[i]!;
        const cards = typeof hand === "number" ? hand : Object.values(hand).reduce((n, k) => n + k, 0);
        const points = game.points[i]!;
        return (
          <li
            key={i}
            className="player"
            data-colour={player.colour}
            data-current={i === game.current || undefined}
            data-away={!player.connected || undefined}
            aria-current={i === game.current ? "step" : undefined}
          >
            <span className="player-swatch" aria-hidden />
            <span className="player-name">
              {player.nickname}
              {i === seat && <span className="player-you"> (ти)</span>}
            </span>
            <span className="player-points" aria-label={`${points} ${pointsWord(points)}`}>
              {points}
            </span>
            <span className="player-meta">
              {player.connected ? cardCount(cards) : "не е тука"}
              {/* Ticket #12 adds Развојни карти counts and the Најдолг пат / Сончева страна awards here. */}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
