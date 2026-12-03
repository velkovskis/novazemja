import { expect, test } from "bun:test";
import type { LogEntry } from "../../../protocol";
import { hexCorners, hexes } from "../../../rules/board";
import { logLines } from "../logText";

const names = ["Ана", "Бојан", "Цвета"];
const corner = hexCorners(hexes.find((h) => h.name === "Скопско Поле")!)[0]!;

test("an award taken from another player says from whom, under the move that took it", () => {
  const entry: LogEntry = {
    player: 0,
    intent: { type: "playDevCard", card: "knight" },
    awards: [{ award: "largestArmy", from: 1, to: 0 }],
  };
  expect(logLines(entry, names)).toEqual(["Ана одигра Сонце", "Сончева страна: Ана ја зеде од Бојан"]);
});

test("a first award says it is worth 2 points; a broken Пат can leave nobody holding it", () => {
  const first: LogEntry = {
    player: 2,
    intent: { type: "playDevCard", card: "roadBuilding", roads: [] },
    awards: [{ award: "longestRoad", from: null, to: 2 }],
  };
  expect(logLines(first, names).at(-1)).toBe("Најдолг пат: Цвета го доби, +2 поени");

  const broken: LogEntry = {
    player: 0,
    intent: { type: "build", piece: "settlement", at: corner },
    awards: [{ award: "longestRoad", from: 1, to: null }],
  };
  expect(logLines(broken, names).at(-1)).toBe("Најдолг пат: Бојан го изгуби, сега никој не го држи");
});
