import { describe, expect, test } from "bun:test";
import type { LogEntry } from "../../protocol";
import { hexCorners, hexes } from "../../rules/board";
import { logLines } from "./logText";

const names = ["Ана", "Бојан", "Цвета"];
const corner = (name: string, i: number) => hexCorners(hexes.find((h) => h.name === name)!)[i]!;

describe("production names the place", () => {
  test("a roll says the dice, then what each Поле paid each player, adding a Град's two to a Село's one", () => {
    const entry: LogEntry = {
      player: 0,
      intent: { type: "roll" },
      dice: [3, 5],
      production: [
        { hex: "Пелагонија", player: 1, resource: "wheat", amount: 1 },
        { hex: "Пелагонија", player: 0, resource: "wheat", amount: 1 },
        { hex: "Пелагонија", player: 1, resource: "wheat", amount: 2 },
        { hex: "Сивец", player: 2, resource: "marble", amount: 1 },
      ],
    };

    expect(logLines(entry, names)).toEqual([
      "Ана фрли 8 (3 + 5)",
      "Пелагонија: Бојан +3 пченица",
      "Пелагонија: Ана +1 пченица",
      "Сивец: Цвета +1 мермер",
    ]);
  });

  test("a roll that pays nobody says so, and a 7 calls the Невреме", () => {
    expect(logLines({ player: 1, intent: { type: "roll" }, dice: [1, 1], production: [] }, names)).toEqual([
      "Бојан фрли 2 (1 + 1)",
      "Ниедно поле не роди.",
    ]);
    expect(logLines({ player: 1, intent: { type: "roll" }, dice: [3, 4], production: [] }, names)).toEqual(["Бојан фрли 7 (3 + 4): Невреме!"]);
  });

  test("a setup Село names the Полиња it stands on, and the second one what they paid", () => {
    const entry: LogEntry = {
      player: 2,
      intent: { type: "placeSetup", settlement: corner("Пелагонија", 5), road: "" },
      production: [
        { hex: "Кичевско", player: 2, resource: "wool", amount: 1 },
        { hex: "Пелагонија", player: 2, resource: "wheat", amount: 1 },
      ],
    };

    expect(logLines(entry, names)).toEqual([
      "Цвета постави Село и Пат кај Кичевско, Охридско Езеро и Пелагонија",
      "Кичевско: Цвета +1 волна",
      "Пелагонија: Цвета +1 пченица",
    ]);
  });
});

describe("other moves", () => {
  test("building names where", () => {
    const entry: LogEntry = { player: 0, intent: { type: "build", piece: "city", at: corner("Осогово", 0) } };
    expect(logLines(entry, names)).toEqual(["Ана изгради Град кај Осогово"]);
  });

  test("the Невреме says where it went and whom it took from, never what", () => {
    expect(logLines({ player: 0, intent: { type: "moveStorm", hex: "Сивец", from: 2 } }, names)).toEqual([
      "Ана го однесе Невремето на Сивец и зеде карта од Цвета",
    ]);
    expect(logLines({ player: 0, intent: { type: "moveStorm", hex: "Дојранско Езеро" } }, names)).toEqual([
      "Ана го однесе Невремето на Дојранско Езеро",
    ]);
  });

  test("a discard lists the cards given back", () => {
    expect(logLines({ player: 1, intent: { type: "discard", cards: { wood: 2, ore: 0, wool: 1 } } }, names)).toEqual([
      "Бојан врати 3 карти: 2 дрво, 1 волна",
    ]);
  });

  test("a trade at a Премин says its rate", () => {
    expect(logLines({ player: 0, intent: { type: "bankTrade", give: "marble", get: "ore", port: "Блато" } }, names)).toEqual([
      "Ана даде 2 мермер за 1 руда на Премин Блато",
    ]);
    expect(logLines({ player: 0, intent: { type: "bankTrade", give: "wood", get: "ore" } }, names)).toEqual([
      "Ана даде 4 дрво за 1 руда на Бит Пазар",
    ]);
  });

  test("an offer, its answers and the closed trade say which cards", () => {
    expect(logLines({ player: 0, intent: { type: "offerTrade", give: { wood: 2 }, get: { wool: 1, ore: 1 } } }, names)).toEqual([
      "Ана нуди 2 дрво за 1 волна, 1 руда",
    ]);
    expect(logLines({ player: 1, intent: { type: "answerOffer", accept: true } }, names)).toEqual(["Бојан ја прифати понудата"]);
    expect(logLines({ player: 2, intent: { type: "answerOffer", accept: false } }, names)).toEqual(["Цвета ја одби понудата"]);
    const trade = { give: { wood: 2 }, get: { wool: 1, ore: 1 } };
    expect(logLines({ player: 0, intent: { type: "closeTrade", partner: 1 }, trade }, names)).toEqual([
      "Ана даде 2 дрво на Бојан за 1 волна, 1 руда",
    ]);
  });
});
