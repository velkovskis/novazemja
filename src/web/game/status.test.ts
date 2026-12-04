import { expect, test } from "bun:test";
import type { GameView, Seat } from "../../protocol";
import { newGame } from "../../rules/setup";
import { turnStatus } from "./status";

const players: Seat[] = [
  { nickname: "Ана", colour: "purple", connected: true },
  { nickname: "Бојан", colour: "blue", connected: true },
  { nickname: "Цвета", colour: "orange", connected: false },
];
const view = (change: Partial<GameView>) => ({ ...newGame(3, {}), points: [0, 0, 0], ...change }) as GameView;

test("tells the current player what to do, and the others whom they wait for", () => {
  const game = view({ phase: "roll", current: 0 });
  expect(turnStatus(game, players, 0)).toEqual({ mine: true, text: "Твој ред: фрли ги коцките" });
  expect(turnStatus(game, players, 1)).toEqual({ mine: false, text: "Чекаме Ана да фрли" });
});

test("after a 7, waits for everyone who still has to give cards back, and says who is away", () => {
  const game = view({ phase: "discard", current: 0, toDiscard: [0, 4, 3] });
  expect(turnStatus(game, players, 1)).toEqual({ mine: true, text: "Невреме! Врати 4 карти" });
  expect(turnStatus(game, players, 0)).toEqual({ mine: false, text: "Чекаме Бојан и Цвета (не е тука) да вратат карти" });
  expect(turnStatus({ ...game, toDiscard: [0, 0, 1] }, players, 1)).toEqual({ mine: false, text: "Чекаме Цвета (не е тука) да врати карти" });
});

test("names the winner", () => {
  const game = view({ phase: "over", current: 2 });
  expect(turnStatus(game, players, 2)).toEqual({ mine: true, text: "Победи! Честитки" });
  expect(turnStatus(game, players, 0)).toEqual({ mine: false, text: "Цвета победи" });
});
