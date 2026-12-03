import { Database } from "bun:sqlite";
import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ClientMessage, GameView, Intent, PlayerView, ServerMessage } from "../protocol";
import { corners, edgeCorners, edges, hexCorners, hexes, type Resource } from "../rules/board";
import { checkSettlementSpot, type Game, type Hand } from "../rules/setup";
import { startServer, type ServerOptions, type RoomServer } from "./server";

let dir: string;
let server: RoomServer;
const open: Client[] = [];

/** Stops the server and starts a new one on the same SQLite file, on a new port. */
function restart(options: Partial<ServerOptions> = {}) {
  server?.stop();
  server = startServer({ port: 0, dbPath: join(dir, "soba.db"), staticDir: join(dir, "no-site"), ...options });
}

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "soba-"));
  restart();
});

afterEach(() => {
  for (const client of open.splice(0)) client.close();
  server.stop();
  rmSync(dir, { recursive: true, force: true });
});

type Received<T extends ServerMessage["type"]> = Extract<ServerMessage, { type: T }>;

/** A test player on a real WebSocket. */
type Client = {
  send(message: ClientMessage): void;
  /** Waits for the next message of `type` (that passes `where`), dropping any others received before it. */
  next<T extends ServerMessage["type"]>(type: T, where?: (message: Received<T>) => boolean): Promise<Received<T>>;
  /** Resolves with the latest view received if it passes `where`, or else the next one that does. */
  state(where: (view: PlayerView) => boolean): Promise<PlayerView>;
  close(): void;
  /** Settles when the server closes the socket. */
  closed: Promise<void>;
};

async function connect(url = server.wsUrl): Promise<Client> {
  const ws = new WebSocket(url);
  const inbox: ServerMessage[] = [];
  let latest: PlayerView | undefined;
  let wake = () => {};
  ws.onmessage = (event) => {
    const message: ServerMessage = JSON.parse(String(event.data));
    if (message.type === "state") latest = message.view;
    inbox.push(message);
    wake();
  };
  const closed = Promise.withResolvers<void>();
  ws.onclose = () => closed.resolve();
  const opened = Promise.withResolvers<unknown>();
  ws.onopen = opened.resolve;
  ws.onerror = opened.reject;
  await opened.promise;
  const client: Client = {
    send: (message) => ws.send(JSON.stringify(message)),
    async next<T extends ServerMessage["type"]>(type: T, where = (_: Received<T>) => true) {
      for (;;) {
        const i = inbox.findIndex((m) => m.type === type && where(m as Received<T>));
        if (i >= 0) return inbox.splice(0, i + 1).pop() as Received<T>;
        const woken = Promise.withResolvers<void>();
        wake = woken.resolve;
        await woken.promise;
      }
    },
    async state(where) {
      if (latest && where(latest)) return latest;
      return (await client.next("state", ({ view }) => where(view))).view;
    },
    close: () => ws.close(),
    closed: closed.promise,
  };
  open.push(client);
  return client;
}

async function createRoom() {
  const host = await connect();
  host.send({ type: "create", nickname: "Ана", colour: "purple" });
  const joined = await host.next("joined");
  return { host, room: joined.room, token: joined.token };
}

async function joinRoom(room: string, nickname: string, colour: "blue" | "orange" | "black") {
  const player = await connect();
  player.send({ type: "join", room, nickname, colour });
  const joined = await player.next("joined");
  return { player, ...joined };
}

/** A started game of three: Ана (Домаќин), Бојан, Цвета; resolves once all three see it started. */
async function startedGame() {
  const { host, room, token } = await createRoom();
  const b = await joinRoom(room, "Бојан", "blue");
  const c = await joinRoom(room, "Цвета", "orange");
  host.send({ type: "start" });
  const players = [host, b.player, c.player];
  await Promise.all(players.map((p) => p.next("state", ({ view }) => view.started)));
  return { room, tokens: [token, b.token, c.token], players };
}

/** A free corner for a Село that touches a producing Поле, and a free edge touching it. */
function setupSpot(game: GameView): { settlement: string; road: string } {
  const settlement = corners.find((corner) => {
    try {
      checkSettlementSpot(game as Game, corner);
    } catch {
      return false;
    }
    return hexes.some((hex) => hex.terrain !== "lake" && hexCorners(hex).includes(corner));
  })!;
  return { settlement, road: edges.find((edge) => edgeCorners(edge).includes(settlement))! };
}

/** Plays the whole setup round (seats 0, 1, 2, 2, 1, 0) and returns each player's view after it. */
async function playSetup(players: Client[]) {
  for (const [placed, seat] of [0, 1, 2, 2, 1, 0].entries()) {
    const view = await players[seat]!.state(({ game }) => Object.keys(game?.settlements ?? {}).length === placed);
    players[seat]!.send({ type: "intent", intent: { type: "placeSetup", ...setupSpot(view.game!) } });
  }
  return Promise.all(players.map((p) => p.state(({ game }) => game?.phase === "roll")));
}

test("players create, join and start a Соба", async () => {
  const { host, room } = await createRoom();
  expect((await host.next("state")).view.players).toEqual([{ nickname: "Ана", colour: "purple", connected: true }]);

  const b = await joinRoom(room, "Бојан", "blue");
  const c = await joinRoom(room, "Цвета", "orange");
  expect([b.seat, c.seat]).toEqual([1, 2]);

  host.send({ type: "start" });
  const { view } = await c.player.next("state", ({ view }) => view.started);
  expect(view.seat).toBe(2);
  expect(view.players.map((p) => p.nickname)).toEqual(["Ана", "Бојан", "Цвета"]);
  expect(view.game?.phase).toBe("setup");
  expect(view.game?.hands).toHaveLength(3);
});

test("someone opening the link sees who is in the Соба before joining", async () => {
  const { room } = await createRoom();
  await joinRoom(room, "Бојан", "blue");
  const guest = await connect();
  guest.send({ type: "peek", room });
  expect((await guest.next("room")).info).toEqual({
    room,
    started: false,
    players: [
      { nickname: "Ана", colour: "purple", connected: true },
      { nickname: "Бојан", colour: "blue", connected: true },
    ],
  });
});

test("a taken colour, a fifth player and joining a started game are refused", async () => {
  const { host, room } = await createRoom();
  const taken = await connect();
  taken.send({ type: "join", room, nickname: "Бојан", colour: "purple" });
  expect((await taken.next("error")).message).toBe("Таа боја е зафатена");

  await joinRoom(room, "Бојан", "blue");
  await joinRoom(room, "Цвета", "orange");
  await joinRoom(room, "Дарко", "black");
  const fifth = await connect();
  fifth.send({ type: "join", room, nickname: "Ема", colour: "black" });
  expect((await fifth.next("error")).message).toBe("Собата е полна");

  host.send({ type: "start" });
  await host.next("state", ({ view }) => view.started);
  const late = await connect();
  late.send({ type: "join", room, nickname: "Ема", colour: "black" });
  expect((await late.next("error")).message).toBe("Играта веќе почна");
});

test("only the Домаќин starts, and only with 3 or 4 players", async () => {
  const { host, room } = await createRoom();
  const b = await joinRoom(room, "Бојан", "blue");
  host.send({ type: "start" });
  expect((await host.next("error")).message).toBe("Потребни се 3 или 4 играчи");
  await joinRoom(room, "Цвета", "orange");
  b.player.send({ type: "start" });
  expect((await b.player.next("error")).message).toBe("Само Домаќинот ја почнува играта");
});

test("the log names the Полиња that paid each second Село", async () => {
  const { players } = await startedGame();
  const [view] = await playSetup(players);

  const placed = view!.log.filter((entry) => entry.intent.type === "placeSetup");
  expect(placed.slice(0, 3).map((entry) => entry.production)).toEqual([undefined, undefined, undefined]);
  for (const { player, intent, production } of placed.slice(3)) {
    const { settlement } = intent as Extract<Intent, { type: "placeSetup" }>;
    const paying = hexes.filter((hex) => hex.terrain !== "lake" && hexCorners(hex).includes(settlement));
    expect(production).toEqual(paying.map((hex) => ({ hex: hex.name, player, resource: hex.terrain as Resource, amount: 1 })));
  }
});

test("each player sees only their own hand", async () => {
  const { players } = await startedGame();
  const views = await playSetup(players);

  const hands = views.map((view) => view.game!.hands[view.seat] as Hand);
  const sizes = hands.map((hand) => Object.values(hand).reduce((n, k) => n + k, 0));
  expect(sizes.every((n) => n > 0)).toBe(true);
  for (const view of views) {
    view.game!.hands.forEach((hand, seat) => expect(hand).toEqual(seat === view.seat ? hands[seat]! : sizes[seat]!));
  }
});

test("an illegal intent is refused and changes nothing", async () => {
  const { players } = await startedGame();
  const [host, b] = players as [Client, Client];

  b.send({ type: "intent", intent: { type: "roll" } });
  expect((await b.next("error")).message).toBe("Not the time to roll");
  b.send({ type: "intent", intent: { type: "placeSetup", settlement: "nowhere", road: "nowhere" } });
  expect((await b.next("error")).message).toBe("Not your turn");
  b.send({ type: "intent", intent: { type: "cheat" } as never });
  expect((await b.next("error")).message).toBe("Unknown intent");

  // The game is untouched: no update went out, and Ана can still make the first placement.
  const view = await host.state(({ started }) => started);
  host.send({ type: "intent", intent: { type: "placeSetup", ...setupSpot(view.game!) } });
  const after = await b.next("state");
  expect(after.view.game?.current).toBe(1);
  expect(after.view.log).toHaveLength(1);
});

test("the server rolls the dice and logs them", async () => {
  const { players } = await startedGame();
  await playSetup(players);
  players[0]!.send({ type: "intent", intent: { type: "roll" } });
  const { view } = await players[1]!.next("state", ({ view }) => view.game?.phase !== "roll");
  const entry = view.log.at(-1)!;
  expect(entry.player).toBe(0);
  expect(entry.intent).toEqual({ type: "roll" });
  expect(entry.dice!.every((d) => d >= 1 && d <= 6)).toBe(true);
});

test("a player rejoins their seat with the token after a disconnect", async () => {
  const { room, tokens, players } = await startedGame();
  const [host, b] = players as [Client, Client];
  b.close();
  await host.next("state", ({ view }) => !view.players[1]!.connected);

  const back = await connect();
  back.send({ type: "rejoin", room, token: tokens[1]! });
  expect(await back.next("joined")).toEqual({ type: "joined", room, seat: 1, token: tokens[1]! });
  expect((await back.next("state")).view.seat).toBe(1);
  await host.next("state", ({ view }) => view.players[1]!.connected);

  const stranger = await connect();
  stranger.send({ type: "rejoin", room, token: "guess" });
  expect((await stranger.next("error")).message).toBe("Не си во оваа Соба");
});

test("the game survives a server restart and players rejoin with their tokens", async () => {
  const { room, tokens, players } = await startedGame();
  const before = await playSetup(players);

  restart();
  await Promise.all(players.map((p) => p.closed));
  const back = await Promise.all(
    tokens.map(async (token) => {
      const client = await connect();
      client.send({ type: "rejoin", room, token });
      return client;
    }),
  );
  for (const [seat, client] of back.entries()) {
    const { view } = await client.next("state", ({ view }) => view.players.every((p) => p.connected));
    expect(view.seat).toBe(seat);
    expect(view.game).toEqual(before[seat]!.game);
  }
  back[0]!.send({ type: "intent", intent: { type: "roll" } });
  await back[2]!.next("state", ({ view }) => view.game?.phase !== "roll");
});

test("the sweep deletes a Соба 7 days after its last move", async () => {
  const day = 24 * 60 * 60 * 1000;
  const start = Date.parse("2026-01-01T00:00:00Z");
  let clock = start;
  restart({ now: () => clock });
  const idle = await startedGame();
  clock = start + day;
  const { host: busy, room: busyRoom } = await createRoom();

  clock = start + 7 * day - 1;
  expect(server.sweep()).toEqual([]);
  clock = start + 7 * day;
  expect(server.sweep()).toEqual([idle.room]);
  await Promise.all(idle.players.map(async (p) => (await p.next("ended"), await p.closed)));

  const late = await connect();
  late.send({ type: "rejoin", room: idle.room, token: idle.tokens[0]! });
  expect((await late.next("error")).message).toBe("Нема таква Соба");
  busy.send({ type: "peek", room: busyRoom });
  expect((await busy.next("room")).info.players).toHaveLength(1);
});

test("the Домаќин ends the Соба, nobody else can", async () => {
  const { room, tokens, players } = await startedGame();
  players[1]!.send({ type: "end" });
  expect((await players[1]!.next("error")).message).toBe("Само Домаќинот ја завршува Собата");
  players[0]!.send({ type: "end" });
  await Promise.all(players.map(async (p) => (await p.next("ended"), await p.closed)));
  const late = await connect();
  late.send({ type: "rejoin", room, token: tokens[1]! });
  expect((await late.next("error")).message).toBe("Нема таква Соба");
});

test("the server serves the built frontend, with index.html for app routes", async () => {
  const site = join(dir, "dist");
  mkdirSync(join(site, "assets"), { recursive: true });
  writeFileSync(join(site, "index.html"), "<!doctype html><title>Нова земја</title>");
  writeFileSync(join(site, "assets", "app.js"), "console.log(1)");
  restart({ staticDir: site });

  expect(await (await fetch(`${server.url}/assets/app.js`)).text()).toBe("console.log(1)");
  for (const path of ["/", "/soba/abc123"]) {
    const res = await fetch(`${server.url}${path}`);
    expect(res.headers.get("content-type")).toStartWith("text/html");
    expect(await res.text()).toContain("Нова земја");
  }
  // Paths outside the build dir get the app, not the file.
  expect(await (await fetch(`${server.url}/..%2F..%2Fsoba.db`)).text()).toContain("Нова земја");
});

/** Stops the server, changes the stored game of `room` with `change`, restarts and rejoins every seat. */
async function doctor(room: string, tokens: string[], players: Client[], change: (game: Game) => void) {
  server.stop();
  await Promise.all(players.map((p) => p.closed));
  const db = new Database(join(dir, "soba.db"));
  const { data } = db.query<{ data: string }, [string]>("SELECT data FROM rooms WHERE id = ?").get(room)!;
  const stored = JSON.parse(data);
  change(stored.game);
  db.query("UPDATE rooms SET data = ? WHERE id = ?").run(JSON.stringify(stored), room);
  db.close();
  restart();
  return Promise.all(
    tokens.map(async (token) => {
      const client = await connect();
      client.send({ type: "rejoin", room, token });
      await client.next("state");
      return client;
    }),
  );
}

test("a player buys and plays Развојни карти; the others see only counts and public points", async () => {
  const { room, tokens, players } = await startedGame();
  const before = await playSetup(players);
  const base = before[0]!.game!.points[0]!;
  const [ana, bojan] = await doctor(room, tokens, players, (game) => {
    game.phase = "build";
    game.rolled = true;
    game.hands[0] = { wood: 0, marble: 0, wool: 1, wheat: 1, ore: 1 };
    game.deck = ["Кокино"];
    game.devCards[0] = ["yearOfPlenty"];
  });

  ana!.send({ type: "intent", intent: { type: "buyDevCard" } });
  const mine = await ana!.state(({ log }) => log.at(-1)?.intent.type === "buyDevCard");
  expect(mine.game!.devCards[0]).toEqual(["yearOfPlenty", "Кокино"]);
  expect(mine.game!.bought).toEqual(["Кокино"]);
  expect(mine.game!.points[0]).toBe(base + 1);
  expect(mine.log.at(-1)).toEqual({ player: 0, intent: { type: "buyDevCard" } });

  const theirs = await bojan!.state(({ log }) => log.at(-1)?.intent.type === "buyDevCard");
  expect(theirs.game!.devCards[0]).toBe(2);
  expect(theirs.game!.bought).toBe(1);
  expect(theirs.game!.points[0]).toBe(base);
  expect(theirs.game!.deck).toBe(0);
  expect(JSON.stringify(theirs)).not.toContain("Кокино");

  ana!.send({ type: "intent", intent: { type: "playDevCard", card: "yearOfPlenty", resources: ["ore", "ore"] } });
  const played = await bojan!.state(({ log }) => log.at(-1)?.intent.type === "playDevCard");
  expect(played.game!.devCards[0]).toBe(1);
  expect(played.game!.hands[0]).toBe(2);
  expect(played.log.at(-1)).toEqual({ player: 0, intent: { type: "playDevCard", card: "yearOfPlenty", resources: ["ore", "ore"] } });

  // The bought Знаменитост can't be played, and a second card this turn is refused.
  ana!.send({ type: "intent", intent: { type: "playDevCard", card: "monopoly", resource: "ore" } });
  expect((await ana!.next("error")).message).toBe("One Развојна карта per turn");
});

test("a Сонце moves the Невреме; the log never says which card was taken", async () => {
  const { room, tokens, players } = await startedGame();
  const before = await playSetup(players);
  const target = Object.entries(before[0]!.game!.settlements).find(([, owner]) => owner === 1)![0];
  const hex = hexes.find((h) => h.terrain !== "lake" && hexCorners(h).includes(target) && h.name !== before[0]!.game!.storm)!;
  const [ana, bojan, cveta] = await doctor(room, tokens, players, (game) => {
    game.devCards[0] = ["knight"];
    game.hands[1] = { wood: 0, marble: 0, wool: 0, wheat: 0, ore: 1 };
  });

  ana!.send({ type: "intent", intent: { type: "playDevCard", card: "knight" } });
  await ana!.state(({ game }) => game?.phase === "storm");
  ana!.send({ type: "intent", intent: { type: "moveStorm", hex: hex.name, from: 1 } });
  const views = await Promise.all([ana, bojan, cveta].map((p) => p!.state(({ game }) => game?.storm === hex.name)));
  expect((views[0]!.game!.hands[0] as Hand).ore).toBeGreaterThanOrEqual(1);
  expect(views[0]!.game!.knights[0]).toBe(1);
  for (const view of views) expect(view.log.at(-1)).toEqual({ player: 0, intent: { type: "moveStorm", hex: hex.name, from: 1 } });
});

test("when an award changes hands, everyone's log says who lost it and who took it", async () => {
  const { room, tokens, players } = await startedGame();
  await playSetup(players);
  const clients = await doctor(room, tokens, players, (game) => {
    game.devCards[0] = ["knight"];
    game.knights = [3, 3, 0];
    game.largestArmy = 1;
  });

  clients[0]!.send({ type: "intent", intent: { type: "playDevCard", card: "knight" } });
  const views = await Promise.all(clients.map((p) => p.state(({ game }) => game?.phase === "storm")));
  for (const view of views) {
    expect(view.game!.largestArmy).toBe(0);
    expect(view.log.at(-1)).toEqual({
      player: 0,
      intent: { type: "playDevCard", card: "knight" },
      awards: [{ award: "largestArmy", from: 1, to: 0 }],
    });
  }
});

test("a trade between two players is logged for everyone with the cards that changed hands", async () => {
  const { room, tokens, players } = await startedGame();
  await playSetup(players);
  const [ana, bojan, cveta] = await doctor(room, tokens, players, (game) => {
    game.phase = "build";
    game.rolled = true;
    game.hands[0] = { wood: 1, marble: 0, wool: 0, wheat: 0, ore: 0 };
    game.hands[1] = { wood: 0, marble: 0, wool: 1, wheat: 0, ore: 0 };
  });

  ana!.send({ type: "intent", intent: { type: "offerTrade", give: { wood: 1 }, get: { wool: 1 } } });
  await bojan!.state(({ game }) => game?.offer !== undefined);
  bojan!.send({ type: "intent", intent: { type: "answerOffer", accept: true } });
  await ana!.state(({ game }) => game?.offer?.accepted.includes(1) === true);
  ana!.send({ type: "intent", intent: { type: "closeTrade", partner: 1 } });

  const views = await Promise.all([ana, bojan, cveta].map((p) => p!.state(({ log }) => log.at(-1)?.intent.type === "closeTrade")));
  for (const view of views) {
    expect(view.log.at(-1)).toEqual({ player: 0, intent: { type: "closeTrade", partner: 1 }, trade: { give: { wood: 1 }, get: { wool: 1 } } });
    expect(view.game!.offer).toBeUndefined();
  }
  expect(views[0]!.game!.hands[0]).toEqual({ wood: 0, marble: 0, wool: 1, wheat: 0, ore: 0 });
});

test("the log keeps only the checked fields of an intent, as the rules read them", async () => {
  const { room, tokens, players } = await startedGame();
  await playSetup(players);
  const [ana, bojan, cveta] = await doctor(room, tokens, players, (game) => {
    game.phase = "build";
    game.rolled = true;
    game.hands[0] = { wood: 1, marble: 0, wool: 0, wheat: 0, ore: 0 };
    game.hands[1] = { wood: 0, marble: 0, wool: 1, wheat: 0, ore: 0 };
  });

  ana!.send({ type: "intent", intent: { type: "offerTrade", give: { wood: 1 }, get: { wool: 1 }, junk: "x".repeat(1000) } as Intent });
  await bojan!.state(({ game }) => game?.offer !== undefined);
  bojan!.send({ type: "intent", intent: { type: "answerOffer", accept: "yes", note: "прифати" } as unknown as Intent });

  const views = await Promise.all([ana, bojan, cveta].map((p) => p!.state(({ log }) => log.at(-1)?.intent.type === "answerOffer")));
  for (const view of views) {
    expect(view.log.at(-2)).toEqual({ player: 0, intent: { type: "offerTrade", give: { wood: 1 }, get: { wool: 1 } } });
    expect(view.log.at(-1)).toEqual({ player: 1, intent: { type: "answerOffer", accept: false } });
    expect(view.game!.offer!.declined).toEqual([1]);
  }
});
