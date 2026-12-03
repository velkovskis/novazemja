import { isHost, type RoomInfo } from "../../protocol";
import { roomPath } from "../net/useRoom";
import { EndRoom } from "./EndRoom";
import { waitingText } from "./roomText";
import { ShareLink } from "./ShareLink";

/** Who is in the Соба before the game: the link to share, the seats, and the Домаќин's Start and End. */
export function WaitingRoom({ room, seat, online, onStart, onEnd }: { room: RoomInfo; seat: number; online: boolean; onStart(): void; onEnd(): void }) {
  const host = isHost(seat);
  const count = room.players.length;
  const { title, hint } = waitingText(count, host, room.players[0]?.nickname ?? "Домаќинот");
  // Until there are enough players, inviting them is the job; then starting is.
  const share = count < 4 && <ShareLink url={`${location.origin}${roomPath(room.room)}`} />;
  return (
    <section className="panel" aria-labelledby="waiting-title">
      <h2 id="waiting-title">{title}</h2>
      <p className="panel-lead">{hint}</p>
      {host && count >= 3 && (
        <button type="button" className="button button-primary button-wide" onClick={onStart} disabled={!online}>
          Почни ја играта
        </button>
      )}
      {count < 3 && share}
      <ol className="seats" aria-label="Играчи">
        {[0, 1, 2, 3].map((i) => {
          const player = room.players[i];
          if (!player) {
            return (
              <li key={i} className="seat seat-free">
                <span className="swatch" aria-hidden />
                <span className="seat-name">слободно место</span>
              </li>
            );
          }
          return (
            <li key={i} className="seat" data-colour={player.colour} data-away={!player.connected || undefined}>
              <span className="swatch" aria-hidden />
              <span className="seat-name">{player.nickname}</span>
              {i === seat && <span className="seat-tag">ти</span>}
              {isHost(i) && <span className="seat-tag">Домаќин</span>}
              {!player.connected && <span className="seat-away">не е тука</span>}
            </li>
          );
        })}
      </ol>
      {count === 3 && share}
      {host && (
        <div className="panel-foot">
          <EndRoom onEnd={onEnd} />
        </div>
      )}
    </section>
  );
}
