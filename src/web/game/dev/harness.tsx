// Dev-only: plays GameScreen against the real server until the room screens (#9) land. Not part of the build.
// /game/dev/harness.html?name=Ана&colour=red creates a Соба; add &room=<id> to join one. Reload rejoins (per tab).
import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/fira-sans-condensed/500.css";
import "@fontsource/fira-sans-condensed/600.css";
import "@fontsource/fira-sans-condensed/700.css";
import "../../app.css";
import type { ClientMessage, Colour, PlayerView, ServerMessage } from "../../../protocol";
import { GameScreen } from "../GameScreen";

const params = new URLSearchParams(location.search);
const nickname = params.get("name") ?? "Ана";
const colour = (params.get("colour") ?? "red") as Colour;
const key = `harness:${nickname}`;

function Harness() {
  const [view, setView] = useState<PlayerView>();
  const [error, setError] = useState<string>();
  const socket = useRef<WebSocket>(null);
  const send = (message: ClientMessage) => socket.current?.send(JSON.stringify(message));

  useEffect(() => {
    const ws = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws`);
    socket.current = ws;
    ws.onopen = () => {
      const saved = sessionStorage.getItem(key);
      const room = params.get("room");
      if (saved) send({ type: "rejoin", ...JSON.parse(saved) });
      else if (room) send({ type: "join", room, nickname, colour });
      else send({ type: "create", nickname, colour });
    };
    ws.onmessage = (event) => {
      const message: ServerMessage = JSON.parse(String(event.data));
      if (message.type === "joined") sessionStorage.setItem(key, JSON.stringify({ room: message.room, token: message.token }));
      if (message.type === "state") {
        setView(message.view);
        setError(undefined);
      }
      if (message.type === "error") setError(message.message);
    };
    return () => ws.close();
  }, []);

  if (!view) return <p>…</p>;
  if (!view.game) {
    return (
      <div className="app">
        <p data-room={view.room}>Соба {view.room}: {view.players.map((p) => p.nickname).join(", ")}</p>
        {view.seat === 0 && <button onClick={() => send({ type: "start" })}>Почни</button>}
        {error && <p>{error}</p>}
      </div>
    );
  }
  return (
    <div className="app">
      <GameScreen view={view} seat={view.seat} room={view} sendIntent={(intent) => send({ type: "intent", intent })} error={error} />
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<Harness />);
