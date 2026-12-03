import { describe, expect, test } from "bun:test";
import { edgeCorners, ports } from "../../../rules/board";
import { lacking, newGame } from "../../../rules/setup";
import { costs } from "../../../rules/turn";
import { bankRates } from "./rates";

const onPort = (name: string) => edgeCorners(ports.find((p) => p.name === name)!.edge)[0]!;

describe("rates with the bank", () => {
  test("without a Премин every resource goes 4:1 at the Бит Пазар", () => {
    const game = newGame(3, {});
    game.settlements[onPort("Блато")] = 1;

    expect(bankRates(game, 0)).toEqual({ wood: { rate: 4 }, marble: { rate: 4 }, wool: { rate: 4 }, wheat: { rate: 4 }, ore: { rate: 4 } });
  });

  test("a 3:1 Премин serves every resource, a 2:1 one only its own", () => {
    const game = newGame(3, {});
    game.settlements[onPort("Блато")] = 0;
    game.cities[onPort("Табановце")] = 0;

    expect(bankRates(game, 0)).toEqual({
      wood: { rate: 3, port: "Табановце" },
      marble: { rate: 2, port: "Блато" },
      wool: { rate: 3, port: "Табановце" },
      wheat: { rate: 3, port: "Табановце" },
      ore: { rate: 3, port: "Табановце" },
    });
  });
});

test("the cards a hand lacks, for an offer or a price", () => {
  const hand = { wood: 1, marble: 0, wool: 3, wheat: 0, ore: 5 };

  expect(lacking(hand, { wool: 2 })).toEqual({});
  expect(lacking(hand, { wood: 2, wheat: 1 })).toEqual({ wood: 1, wheat: 1 });
  expect(lacking(hand, costs.settlement)).toEqual({ marble: 1, wheat: 1 });
  expect(lacking(hand, costs.devCard)).toEqual({ wheat: 1 });
});
