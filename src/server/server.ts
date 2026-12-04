import { stat } from "node:fs/promises";
import { join, resolve, sep } from "node:path";
import type { ServerWebSocket } from "bun";
import { colours, isHost, type ClientMessage, type Colour, type PlayerView, type RoomInfo, type ServerMessage } from "../protocol";
import { dealNumbers, type Rng } from "../rules/board";
import { newGame } from "../rules/setup";
import { applyIntent } from "./intents";
import { RoomStore, type Room } from "./store";
import { gameView } from "./view";

export type ServerOptions = {
  /** 0 picks a free port. */
  port: number;
  dbPath: string;
  /** The built frontend; any path that is not a file in it gets its index.html. */
  staticDir?: string;
  /** Milliseconds since the epoch, like Date.now. */
  now?: () => number;
  rng?: Rng;
  sweepEveryMs?: number;
};

export type RoomServer = {
  /** http://host:port */
  url: string;
  /** The WebSocket endpoint. */
  wsUrl: string;
  /** Deletes every Соба idle for 7 days, telling its players; returns their ids. Also runs on a timer. */
  sweep(): string[];
  stop(): void;
};

const idleLimit = 7 * 24 * 60 * 60 * 1000;
const logLength = 100;

type Socket = ServerWebSocket<{ room?: string; seat?: number }>;

/** Refused: the message goes back to the sender as an `error`. */
class Refusal extends Error {}

export function startServer({
  port,
  dbPath,
  staticDir = join(import.meta.dir, "../../dist"),
  now = Date.now,
  rng = Math.random,
  sweepEveryMs = 60 * 60 * 1000,
}: ServerOptions): RoomServer {
  const store = new RoomStore(dbPath);
  /** Connected sockets by Соба, then seat. */
  const sockets = new Map<string, Map<number, Socket>>();
  let stopped = false;

  const send = (ws: Socket, message: ServerMessage) => ws.send(JSON.stringify(message));

  const info = (room: Room): RoomInfo => ({
    room: room.id,
    players: room.players.map(({ nickname, colour }, seat) => ({ nickname, colour, connected: !!sockets.get(room.id)?.has(seat) })),
    started: room.game !== null,
  });

  function broadcast(room: Room) {
    const shared = info(room);
    for (const [seat, ws] of sockets.get(room.id) ?? []) {
      const view: PlayerView = { ...shared, seat, game: room.game && gameView(room.game, seat), log: room.log };
      send(ws, { type: "state", view });
    }
  }

  function detach(ws: Socket) {
    const { room, seat } = ws.data;
    if (room === undefined || seat === undefined) return;
    ws.data = {};
    const seats = sockets.get(room);
    if (seats?.get(seat) !== ws) return;
    seats.delete(seat);
    if (!seats.size) sockets.delete(room);
    const left = store.get(room);
    if (left) broadcast(left);
  }

  function attach(ws: Socket, room: Room, seat: number, token: string) {
    detach(ws);
    const seats = sockets.get(room.id) ?? new Map<number, Socket>();
    sockets.set(room.id, seats);
    // The same seat on a new socket (another tab, or a reconnect before the old socket timed out) replaces the old one.
    const old = seats.get(seat);
    if (old) {
      old.data = {};
      old.close();
    }
    seats.set(seat, ws);
    ws.data = { room: room.id, seat };
    send(ws, { type: "joined", room: room.id, seat, token });
    broadcast(room);
  }

  function close(id: string) {
    const seats = sockets.get(id);
    sockets.delete(id);
    for (const ws of seats?.values() ?? []) {
      ws.data = {};
      send(ws, { type: "ended" });
      ws.close();
    }
  }

  function seated(ws: Socket): { room: Room; seat: number } {
    const { room: id, seat } = ws.data;
    const room = id === undefined ? undefined : store.get(id);
    if (!room || seat === undefined) throw new Refusal("Не си во Соба");
    return { room, seat };
  }

  function newSeat(room: Room, nickname: unknown, colour: unknown): { seat: number; token: string } {
    const name = typeof nickname === "string" ? nickname.trim() : "";
    if (!name || name.length > 20) throw new Refusal("Внеси име до 20 знаци");
    if (!colours.includes(colour as Colour)) throw new Refusal("Избери боја");
    if (room.players.some((p) => p.colour === colour)) throw new Refusal("Таа боја е зафатена");
    const token = crypto.randomUUID();
    room.players.push({ nickname: name, colour: colour as Colour, token });
    return { seat: room.players.length - 1, token };
  }

  function handle(ws: Socket, message: ClientMessage) {
    switch (message.type) {
      case "create": {
        const room: Room = { id: crypto.randomUUID().replaceAll("-", "").slice(0, 10), players: [], game: null, log: [] };
        const { seat, token } = newSeat(room, message.nickname, message.colour);
        store.save(room, now());
        return attach(ws, room, seat, token);
      }
      case "join": {
        const room = store.get(String(message.room));
        if (!room) throw new Refusal("Нема таква Соба");
        if (room.game) throw new Refusal("Играта веќе почна");
        if (room.players.length >= 4) throw new Refusal("Собата е полна");
        const { seat, token } = newSeat(room, message.nickname, message.colour);
        store.save(room, now());
        return attach(ws, room, seat, token);
      }
      case "rejoin": {
        const room = store.get(String(message.room));
        if (!room) throw new Refusal("Нема таква Соба");
        const seat = room.players.findIndex((p) => p.token === message.token);
        if (seat < 0) throw new Refusal("Не си во оваа Соба");
        return attach(ws, room, seat, room.players[seat]!.token);
      }
      case "peek": {
        const room = store.get(String(message.room));
        if (!room) throw new Refusal("Нема таква Соба");
        return send(ws, { type: "room", info: info(room) });
      }
      case "start": {
        const { room, seat } = seated(ws);
        if (!isHost(seat)) throw new Refusal("Само Домаќинот ја почнува играта");
        if (room.game) throw new Refusal("Играта веќе почна");
        const n = room.players.length;
        if (n !== 3 && n !== 4) throw new Refusal("Потребни се 3 или 4 играчи");
        room.game = newGame(n, dealNumbers(rng));
        store.save(room, now());
        return broadcast(room);
      }
      case "end": {
        const { room, seat } = seated(ws);
        if (!isHost(seat)) throw new Refusal("Само Домаќинот ја завршува Собата");
        store.delete(room.id);
        return close(room.id);
      }
      case "intent": {
        const { room, seat } = seated(ws);
        if (!room.game) throw new Refusal("Играта уште не почнала");
        let applied;
        try {
          applied = applyIntent(room.game, seat, message.intent, rng);
        } catch (error) {
          throw new Refusal(error instanceof Error ? error.message : "Не може");
        }
        room.game = applied.game;
        room.log = [...room.log, applied.entry].slice(-logLength);
        store.save(room, now());
        return broadcast(room);
      }
      default:
        throw new Refusal("Непозната порака");
    }
  }

  function sweep() {
    const ids = store.deleteIdleSince(now() - idleLimit);
    for (const id of ids) close(id);
    return ids;
  }
  const timer = setInterval(sweep, sweepEveryMs);

  async function serveStatic(pathname: string) {
    const root = resolve(staticDir);
    const path = resolve(root, `.${decodeURIComponent(pathname)}`);
    const isFile = (p: string) => stat(p).then((s) => s.isFile(), () => false);
    if (path.startsWith(root + sep) && (await isFile(path))) return new Response(Bun.file(path));
    const index = join(root, "index.html");
    if (await isFile(index)) return new Response(Bun.file(index));
    return new Response("Not found", { status: 404 });
  }

  const server = Bun.serve({
    port,
    fetch(req, server) {
      const { pathname } = new URL(req.url);
      if (pathname === "/ws") return server.upgrade(req, { data: {} }) ? undefined : new Response("Upgrade required", { status: 426 });
      return serveStatic(pathname);
    },
    websocket: {
      data: {} as Socket["data"],
      message(ws, raw) {
        try {
          let message: ClientMessage;
          try {
            message = JSON.parse(String(raw));
          } catch {
            throw new Refusal("Неважечка порака");
          }
          if (typeof message !== "object" || message === null) throw new Refusal("Неважечка порака");
          handle(ws, message);
        } catch (error) {
          if (!(error instanceof Refusal)) throw error;
          send(ws, { type: "error", message: error.message });
        }
      },
      close(ws) {
        if (!stopped) detach(ws);
      },
    },
  });

  return {
    url: server.url.origin,
    wsUrl: `${server.url.origin.replace(/^http/, "ws")}/ws`,
    sweep,
    stop() {
      stopped = true;
      clearInterval(timer);
      server.stop(true);
      store.close();
    },
  };
}
