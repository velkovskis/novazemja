import type { Intent, PlayerView, RoomInfo } from "../../protocol";
import { Board } from "../board/Board";

/** Placeholder until the game screen (ticket #10) lands: the dealt board and who is playing. */
export function GameScreen({ view, room }: { view: PlayerView; seat: number; room: RoomInfo; sendIntent(intent: Intent): void; error?: string }) {
  return (
    <>
      <header className="app-header">
        <h1>Нова земја</h1>
      </header>
      <main className="app-main">
        <Board numbers={view.game?.numbers ?? {}} storm={view.game?.storm ?? "Охридско Езеро"} />
        <section className="panel">
          <h2>Играта почна</h2>
          <p className="panel-lead">{room.players.map((p) => p.nickname).join(", ")}</p>
        </section>
      </main>
    </>
  );
}
