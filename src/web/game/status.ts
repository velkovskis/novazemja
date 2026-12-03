import type { GameView, Seat } from "../../protocol";
import { cardCount, listText } from "./logText";

/** One line on whose move it is: what to do when it is yours (`mine`), or whom the game waits for. */
export type Status = { mine: boolean; text: string };

/** What `game` waits for, as `seat` reads it. Absent players are marked, since the game waits for them. */
export function turnStatus(game: GameView, players: readonly Seat[], seat: number): Status {
  const who = (player: number) => players[player]!.nickname + (players[player]!.connected ? "" : " (не е тука)");
  const current = who(game.current);
  const mine = game.current === seat;
  switch (game.phase) {
    case "setup":
      return mine ? { mine, text: "Твој ред: постави Село и Пат" } : { mine, text: `Чекаме ${current} да постави Село и Пат` };
    case "roll":
      return mine ? { mine, text: "Твој ред: фрли ги коцките" } : { mine, text: `Чекаме ${current} да фрли` };
    case "discard": {
      const owed = game.toDiscard[seat]!;
      if (owed) return { mine: true, text: `Невреме! Врати ${cardCount(owed)}` };
      const waiting = game.toDiscard.flatMap((n, player) => (n ? [who(player)] : []));
      return { mine: false, text: `Чекаме ${listText(waiting)} да ${waiting.length > 1 ? "вратат" : "врати"} карти` };
    }
    case "storm":
      return mine
        ? { mine, text: "Невреме! Допри поле каде да оди" }
        : { mine, text: `Чекаме ${current} да го однесе Невремето` };
    case "build":
      return mine ? { mine, text: "Твој ред: гради, па заврши го потегот" } : { mine, text: `На ред е ${current}` };
    case "over":
      return mine ? { mine, text: "Победи! Честитки" } : { mine, text: `${players[game.current]!.nickname} победи` };
  }
}
