import { useEffect, useState, useSyncExternalStore } from "react";
import type { ClientMessage, Colour, Intent } from "../../protocol";
import { RoomClient, type RoomSnapshot } from "./roomClient";

/** The link to a Соба: `/s/<id>`. */
export const roomPath = (room: string) => `/s/${room}`;

export const roomFromPath = (pathname: string) => /^\/s\/([A-Za-z0-9]+)\/?$/.exec(pathname)?.[1];

export type Room = RoomSnapshot & {
  send(message: ClientMessage): void;
  sendIntent(intent: Intent): void;
  create(nickname: string, colour: Colour): void;
  join(nickname: string, colour: Colour): void;
  start(): void;
  end(): void;
  /** Opens the home page (to make a new Соба). */
  leave(): void;
};

/**
 * The page's one WebSocket to `/ws` and the Соба its URL names: rejoins with the stored token, reconnects on its own,
 * and keeps the URL on `/s/<id>` of the Соба it sits in.
 */
export function useRoom(): Room {
  const [client] = useState(
    () =>
      new RoomClient({
        url: `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws`,
        storage: localStorage,
        roomId: roomFromPath(location.pathname),
      }),
  );
  useEffect(() => {
    client.connect();
    const onPopState = () => client.open(roomFromPath(location.pathname));
    addEventListener("popstate", onPopState);
    return () => {
      removeEventListener("popstate", onPopState);
      client.dispose();
    };
  }, [client]);

  const snapshot = useSyncExternalStore(client.subscribe, client.getSnapshot);

  useEffect(() => {
    const path = snapshot.roomId ? roomPath(snapshot.roomId) : "/";
    if (location.pathname !== path) history.pushState(null, "", path);
  }, [snapshot.roomId]);

  const [actions] = useState(() => ({
    send: (message: ClientMessage) => client.send(message),
    sendIntent: (intent: Intent) => client.sendIntent(intent),
    create: (nickname: string, colour: Colour) => client.create(nickname, colour),
    join: (nickname: string, colour: Colour) => client.join(nickname, colour),
    start: () => client.start(),
    end: () => client.end(),
    leave: () => client.open(undefined),
  }));
  return { ...snapshot, ...actions };
}
