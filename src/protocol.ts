/**
 * The Соба protocol between the web client and the server: JSON text frames over one WebSocket at `/ws`.
 * Plain types and constants only, so the browser can import it without pulling in Bun.
 *
 * Joining (any socket, one Соба per socket):
 * - `create` makes a Соба with you as its Домаќин (seat 0); `join` takes the next seat in a Соба that has not started;
 *   `rejoin` restores your seat with the token you got. Each answers `joined` with the token to keep in
 *   `localStorage` under that Соба, then a `state`.
 * - `peek` asks who is in a Соба (for the join screen: taken colours, started or full) and answers `room`.
 *   It does not join; the socket may still send `join` or `rejoin` afterwards.
 *
 * Playing (after joining):
 * - The Домаќин sends `start` once there are 3 or 4 players, or `end` to delete the Соба at any time.
 * - Everyone sends an `intent`. The server checks it with the rules, applies it (rolling the dice itself)
 *   and sends every connected player a fresh `state`: their own view, where other players' hidden cards are counts.
 * - Anything refused answers `error` to the sender only; nothing changes.
 * - `ended` means the Соба is gone (ended by the Домаќин or swept after 7 days without a move); the socket closes.
 *
 * Reconnecting: after a dropped socket or a server restart, open a new socket and send `rejoin`.
 */
import type { DevCard, Hand, Game } from "./rules/setup";
import type { Piece, Production } from "./rules/turn";
import type { Corner, Edge, Resource } from "./rules/board";

export const colours = ["blue", "orange", "purple", "black"] as const;
export type Colour = (typeof colours)[number];

/** Whether `seat` is the Домаќин's: whoever made the Соба sits first. */
export const isHost = (seat: number | undefined) => seat === 0;

/** A move in the game, sent by the player making it. Each `type` maps to one rules function. */
export type Intent =
  | { type: "placeSetup"; settlement: Corner; road: Edge }
  | { type: "roll" }
  | { type: "discard"; cards: Partial<Hand> }
  | { type: "moveStorm"; hex: string; from?: number }
  | { type: "build"; piece: Piece; at: Corner | Edge }
  | { type: "endTurn" }
  | { type: "offerTrade"; give: Partial<Hand>; get: Partial<Hand> }
  | { type: "answerOffer"; accept: boolean }
  | { type: "closeTrade"; partner: number }
  /** Бит Пазар at 4:1, or the rate of the Премин named `port`. */
  | { type: "bankTrade"; give: Resource; get: Resource; port?: string }
  /** The server draws the card; the log entry does not say which. */
  | { type: "buyDevCard" }
  | { type: "playDevCard"; card: "knight" }
  | { type: "playDevCard"; card: "roadBuilding"; roads: Edge[] }
  | { type: "playDevCard"; card: "yearOfPlenty"; resources: [Resource, Resource] }
  | { type: "playDevCard"; card: "monopoly"; resource: Resource };

export type ClientMessage =
  | { type: "create"; nickname: string; colour: Colour }
  | { type: "join"; room: string; nickname: string; colour: Colour }
  | { type: "rejoin"; room: string; token: string }
  | { type: "peek"; room: string }
  | { type: "start" }
  | { type: "end" }
  | { type: "intent"; intent: Intent };

export type Seat = { nickname: string; colour: Colour; connected: boolean };

/** A Соба as anyone may see it before joining. */
export type RoomInfo = { room: string; players: Seat[]; started: boolean };

/** Најдолг пат or Сончева страна changing hands after a move: `from` the old holder `to` the new one (null: nobody). */
export type AwardChange = { award: "longestRoad" | "largestArmy"; from: number | null; to: number | null };

/**
 * One applied intent, in order. `dice` is set on a roll; `production` on a roll and on a second setup Село;
 * `trade` on a closed trade: what the current player gave and got (the offer, which closing deletes);
 * `awards` when the move made an award change hands.
 */
export type LogEntry = {
  player: number;
  intent: Intent;
  dice?: [number, number];
  production?: Production[];
  trade?: { give: Partial<Hand>; get: Partial<Hand> };
  awards?: AwardChange[];
};

/**
 * Fields of `Game` holding each player's secret cards. You see your own; others' show only how many
 * (a record of counts is summed, an array gives its length). Everything shows once the game is over.
 */
export const perPlayerSecrets = ["hands", "devCards"] as const satisfies readonly (keyof Game)[];
type PerPlayerSecret = (typeof perPlayerSecrets)[number];

/**
 * The game as one player sees it: in each of `perPlayerSecrets`, other players' entries are counts; `deck` is only its size;
 * `bought` is only its size unless it is your turn. `points` is each player's score as you may know it: yours in full,
 * others' without their hidden Знаменитости. Everything shows once the game is over.
 */
export type GameView = Omit<Game, PerPlayerSecret | "deck" | "bought"> & { deck: DevCard[] | number; bought: DevCard[] | number; points: number[] } & {
  [K in PerPlayerSecret]: (Game[K][number] | number)[];
};

/** Everything one player sees of their Соба. The Домаќин is seat 0. */
export type PlayerView = RoomInfo & { seat: number; game: GameView | null; log: LogEntry[] };

export type ServerMessage =
  | { type: "joined"; room: string; seat: number; token: string }
  | { type: "room"; info: RoomInfo }
  | { type: "state"; view: PlayerView }
  | { type: "error"; message: string }
  | { type: "ended" };
