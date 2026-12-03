import { useState, type ReactNode } from "react";
import { isHost } from "../protocol";
import { Board } from "./board/Board";
import { FactPlate } from "./FactPlate";
import { GameScreen } from "./game/GameScreen";
import { useRoom, type Room } from "./net/useRoom";
import { EndRoom } from "./room/EndRoom";
import { listNames } from "./room/roomText";
import { SeatForm } from "./room/SeatForm";
import { WaitingRoom } from "./room/WaitingRoom";

/** The whole app: the Соба screens, then the game once the Домаќин starts it. */
export function App() {
  const room = useRoom();
  const offline = room.online === false && room.status !== "ended" && room.status !== "missing" && (
    <p className="offline" role="status">
      Нема врска. Се поврзуваме повторно…
    </p>
  );
  if (room.status === "seated" && room.view?.game && room.room && room.seat !== undefined) {
    return (
      <div className="app">
        {offline}
        <GameScreen view={room.view} seat={room.seat} room={room.room} sendIntent={room.sendIntent} error={room.error} />
        {isHost(room.seat) && (
          <footer className="room-foot">
            <EndRoom onEnd={room.end} />
          </footer>
        )}
      </div>
    );
  }
  return (
    <RoomPage>
      {offline}
      <RoomPanel room={room} />
    </RoomPage>
  );
}

/** A Соба screen: the panel first, with the map beside it (under it on a phone) to explore while waiting. */
function RoomPage({ children }: { children: ReactNode }) {
  const [selected, setSelected] = useState<string>();
  return (
    <div className="app">
      <header className="app-header">
        <h1>Нова земја</h1>
      </header>
      <main className="app-main room-main">
        <div className="room-side">{children}</div>
        <Board numbers={{}} storm="Охридско Езеро" selected={selected} onHexTap={setSelected} />
        <FactPlate hexName={selected} />
      </main>
    </div>
  );
}

function RoomPanel({ room }: { room: Room }) {
  const error = room.error && (
    <p className="panel-error" role="alert">
      {room.error}
    </p>
  );
  const newRoom = (
    <button type="button" className="button button-primary" onClick={room.leave}>
      Направи нова Соба
    </button>
  );

  switch (room.status) {
    case "home":
      return (
        <section className="panel" aria-labelledby="panel-title">
          <h2 id="panel-title">Нова Соба</h2>
          <p className="panel-lead">Направи Соба и испрати им го линкот на другите. Играат тројца или четворица, секој на свој телефон.</p>
          <SeatForm players={[]} action="Направи Соба" disabled={!room.online} onSubmit={room.create} />
          {error}
        </section>
      );
    case "loading":
      return (
        <section className="panel" aria-busy>
          <h2>Ја бараме Собата…</h2>
        </section>
      );
    case "joining": {
      const info = room.room!;
      const names = listNames(info.players.map((p) => p.nickname));
      if (info.started) {
        return (
          <section className="panel" aria-labelledby="panel-title">
            <h2 id="panel-title">Играта веќе почна</h2>
            <p className="panel-lead">
              {names} веќе играат, а во почната игра не може да се влезе. Ако си бил во оваа Соба, отвори го линкот на истиот уред.
            </p>
            {newRoom}
          </section>
        );
      }
      if (info.players.length >= 4) {
        return (
          <section className="panel" aria-labelledby="panel-title">
            <h2 id="panel-title">Собата е полна</h2>
            <p className="panel-lead">Во една Соба играат најмногу четворица, а {names} веќе се тука. Направи своја Соба и покани ги другите.</p>
            {newRoom}
          </section>
        );
      }
      return (
        <section className="panel" aria-labelledby="panel-title">
          <h2 id="panel-title">Влези во Собата</h2>
          <p className="panel-lead">
            {names} {info.players.length === 1 ? "те чека" : "те чекаат"}. Внеси име и избери слободна боја.
          </p>
          <SeatForm players={info.players} action="Влези" disabled={!room.online} onSubmit={room.join} />
          {error}
        </section>
      );
    }
    case "seated":
      if (!room.room || room.seat === undefined) {
        return (
          <section className="panel" aria-busy>
            <h2>Влегуваме…</h2>
          </section>
        );
      }
      return (
        <>
          <WaitingRoom room={room.room} seat={room.seat} online={!!room.online} onStart={room.start} onEnd={room.end} />
          {error}
        </>
      );
    case "ended":
      return (
        <section className="panel" aria-labelledby="panel-title">
          <h2 id="panel-title">Собата е завршена</h2>
          <p className="panel-lead">
            {isHost(room.seat) ? "Ја заврши Собата. Таа е избришана за сите." : "Домаќинот ја заврши Собата, или во неа не се играше седум дена."}
          </p>
          {newRoom}
        </section>
      );
    case "missing":
      return (
        <section className="panel" aria-labelledby="panel-title">
          <h2 id="panel-title">Нема таква Соба</h2>
          <p className="panel-lead">Линкот е погрешен, или Собата е веќе завршена.</p>
          {newRoom}
        </section>
      );
  }
}
