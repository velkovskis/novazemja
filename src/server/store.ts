import { Database } from "bun:sqlite";
import type { Colour, LogEntry } from "../protocol";
import type { Game } from "../rules/setup";

/** A Соба as stored: plain JSON. The Домаќин is seat 0; a seat is a player index in `game`. */
export type Room = {
  id: string;
  players: { nickname: string; colour: Colour; token: string }[];
  game: Game | null;
  log: LogEntry[];
};

/** Rooms in SQLite, one JSON row each, with the time of their last move for the sweep. */
export class RoomStore {
  #db: Database;

  constructor(path: string) {
    this.#db = new Database(path, { create: true, strict: true });
    this.#db.run("PRAGMA journal_mode = WAL");
    this.#db.run("CREATE TABLE IF NOT EXISTS rooms (id TEXT PRIMARY KEY, data TEXT NOT NULL, last_move INTEGER NOT NULL)");
  }

  get(id: string): Room | undefined {
    const row = this.#db.query<{ data: string }, [string]>("SELECT data FROM rooms WHERE id = ?").get(id);
    return row ? JSON.parse(row.data) : undefined;
  }

  /** Saves `room` as moved at `now` (ms). */
  save(room: Room, now: number): void {
    this.#db
      .query("INSERT INTO rooms (id, data, last_move) VALUES (?, ?, ?) ON CONFLICT (id) DO UPDATE SET data = excluded.data, last_move = excluded.last_move")
      .run(room.id, JSON.stringify(room), now);
  }

  delete(id: string): void {
    this.#db.query("DELETE FROM rooms WHERE id = ?").run(id);
  }

  /** Deletes every room whose last move was at or before `cutoff` (ms); returns their ids. */
  deleteIdleSince(cutoff: number): string[] {
    return this.#db
      .query<{ id: string }, [number]>("DELETE FROM rooms WHERE last_move <= ? RETURNING id")
      .all(cutoff)
      .map((row) => row.id);
  }

  close(): void {
    this.#db.close();
  }
}
