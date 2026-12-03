import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Colour } from "../../protocol";
import { startServer, type RoomServer } from "../../server/server";
import { RoomClient, tokenKey, type RoomSnapshot, type TokenStore } from "./roomClient";

let dir: string;
let server: RoomServer;
let port: number;
const clients: RoomClient[] = [];

function serve() {
  server = startServer({ port, dbPath: join(dir, "soba.db"), staticDir: join(dir, "no-site") });
  port = Number(new URL(server.url).port);
}

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "room-client-"));
  port = 0;
  serve();
});

afterEach(() => {
  for (const client of clients.splice(0)) client.dispose();
  server.stop();
  rmSync(dir, { recursive: true, force: true });
});

/** One browser's localStorage. */
function storage(): TokenStore & { items: Map<string, string> } {
  const items = new Map<string, string>();
  return {
    items,
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
    removeItem: (key) => void items.delete(key),
  };
}

/** A browser tab: a connected client on `roomId` (the link it opened), or on the home page. */
function tab(store = storage(), roomId?: string) {
  const client = new RoomClient({ url: server.wsUrl, storage: store, roomId, retryMs: 20 });
  client.connect();
  clients.push(client);
  return client;
}

/** Resolves with the first snapshot (the current one included) that passes `where`. */
function until(client: RoomClient, where: (s: RoomSnapshot) => boolean): Promise<RoomSnapshot> {
  const { promise, resolve } = Promise.withResolvers<RoomSnapshot>();
  const check = () => {
    const snapshot = client.getSnapshot();
    if (!where(snapshot)) return;
    stop();
    resolve(snapshot);
  };
  const stop = client.subscribe(check);
  check();
  return promise;
}

async function host(store = storage()) {
  const client = tab(store);
  await until(client, (s) => !!s.online);
  client.create("Ана", "purple");
  const { roomId } = await until(client, (s) => s.status === "seated" && s.room !== undefined);
  return { client, room: roomId!, store };
}

async function guest(room: string, nickname: string, colour: Colour, store = storage()) {
  const client = tab(store, room);
  await until(client, (s) => s.status === "joining");
  client.join(nickname, colour);
  await until(client, (s) => s.status === "seated" && s.view !== undefined);
  return { client, store };
}

test("the Домаќин creates a Соба and keeps the rejoin token for it", async () => {
  const { client, room, store } = await host();
  const snapshot = client.getSnapshot();
  expect(snapshot.seat).toBe(0);
  expect(snapshot.room?.players.map((p) => p.nickname)).toEqual(["Ана"]);
  expect(store.items.get(tokenKey(room))).toBeString();
  expect(store.items.size).toBe(1);
});

test("someone opening the link sees who is in the Соба, joins, and everyone sees them", async () => {
  const { client: ana, room } = await host();
  const bojan = tab(storage(), room);
  const peeked = await until(bojan, (s) => s.status === "joining");
  expect(peeked.room?.players.map((p) => p.colour)).toEqual(["purple"]);

  bojan.join("Бојан", "blue");
  expect((await until(bojan, (s) => s.view !== undefined)).seat).toBe(1);
  await until(ana, (s) => s.room?.players.length === 2);
});

test("three players start the game and everyone gets it", async () => {
  const { client: ana, room } = await host();
  const { client: bojan } = await guest(room, "Бојан", "blue");
  const { client: cveta } = await guest(room, "Цвета", "orange");
  ana.start();
  for (const client of [ana, bojan, cveta]) {
    const { view, room: info } = await until(client, (s) => !!s.view?.game);
    expect(info?.started).toBe(true);
    expect(view?.game?.phase).toBe("setup");
  }
});

test("reopening the link on the same device rejoins the same seat", async () => {
  const { room } = await host();
  const { client: first, store } = await guest(room, "Бојан", "blue");
  first.dispose();

  const reloaded = tab(store, room);
  const { seat, view } = await until(reloaded, (s) => s.status === "seated" && s.view !== undefined);
  expect(seat).toBe(1);
  expect(view?.players[1]?.nickname).toBe("Бојан");
});

test("a fifth player sees the Соба is full, and is refused if they try anyway", async () => {
  const { room } = await host();
  await guest(room, "Бојан", "blue");
  await guest(room, "Цвета", "orange");
  await guest(room, "Дане", "black");

  const fifth = tab(storage(), room);
  const { room: info } = await until(fifth, (s) => s.status === "joining");
  expect(info?.players).toHaveLength(4);

  fifth.join("Ема", "black");
  expect((await until(fifth, (s) => s.error !== undefined)).error).toBe("Собата е полна");
  expect(fifth.getSnapshot().status).toBe("joining");
});

test("a taken colour is refused and the join screen learns who took it", async () => {
  const { room } = await host();
  const late = tab(storage(), room);
  await until(late, (s) => s.status === "joining");
  await guest(room, "Бојан", "blue");

  late.join("Цвета", "blue");
  const { error, room: info } = await until(late, (s) => s.error !== undefined && s.room?.players.length === 2);
  expect(error).toBe("Таа боја е зафатена");
  expect(info?.players[1]?.colour).toBe("blue");
});

test("a stale token falls back to the join screen and is forgotten", async () => {
  const { room } = await host();
  const store = storage();
  store.setItem(tokenKey(room), "not-a-token");
  const client = tab(store, room);
  await until(client, (s) => s.status === "joining");
  expect(store.items.size).toBe(0);
  expect(client.getSnapshot().error).toBeUndefined();
});

test("a link to no Соба says so", async () => {
  const client = tab(storage(), "nonexistent");
  await until(client, (s) => s.status === "missing");
});

test("when the Домаќин ends the Соба, everyone sees it ended and forgets the token", async () => {
  const { client: ana, room } = await host();
  const { client: bojan, store } = await guest(room, "Бојан", "blue");
  ana.end();
  await until(bojan, (s) => s.status === "ended");
  await until(ana, (s) => s.status === "ended");
  expect(store.items.size).toBe(0);

  bojan.open(undefined);
  expect(bojan.getSnapshot().status).toBe("home");
});

test("after the server restarts, the client reconnects and rejoins on its own", async () => {
  const { client: ana, room } = await host();
  await guest(room, "Бојан", "blue");
  server.stop();
  const { view: before } = await until(ana, (s) => !s.online);
  expect(ana.getSnapshot().status).toBe("seated");
  serve();
  const { seat, view } = await until(ana, (s) => !!s.online && s.view !== before);
  expect(seat).toBe(0);
  expect(view?.players[0]?.connected).toBe(true);
});

test("a refused move shows the server's message", async () => {
  const { client: ana, room } = await host();
  await guest(room, "Бојан", "blue");
  await guest(room, "Цвета", "orange");
  ana.start();
  await until(ana, (s) => !!s.view?.game);
  ana.sendIntent({ type: "roll" });
  expect((await until(ana, (s) => s.error !== undefined)).error).toBeString();
});

test("leaving a Соба for the home page stops its updates", async () => {
  const { client: ana, room } = await host();
  ana.open(undefined);
  expect(ana.getSnapshot()).toMatchObject({ status: "home", roomId: undefined });
  expect(ana.getSnapshot().view).toBeUndefined();
  const { client: bojan } = await guest(room, "Бојан", "blue");
  await until(bojan, (s) => s.room?.players[0]?.connected === false);
  expect(ana.getSnapshot().view).toBeUndefined();
});
