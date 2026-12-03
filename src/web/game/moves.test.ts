import { describe, expect, test } from "bun:test";
import { edgeCorners, hexCorners, hexEdges, hexes } from "../../rules/board";
import { newGame } from "../../rules/setup";
import { buildSpots, cardTaken, setupCorners, setupRoads, shortOf, stormVictims } from "./moves";

const hex = (name: string) => hexes.find((h) => h.name === name)!;
const at = (i: number) => hexCorners(hex("Скопско Поле"))[i]!;
const side = (i: number) => hexEdges(hex("Скопско Поле"))[i]!;

describe("setup round", () => {
  test("a Село may go only where no building is on or next to the corner", () => {
    const game = newGame(3, {});
    game.settlements[at(0)] = 1;

    const spots = setupCorners(game);
    expect(spots).not.toContain(at(0));
    expect(spots).not.toContain(at(1));
    expect(spots).not.toContain(at(5));
    expect(spots).toContain(at(2));
  });

  test("its Пат is one of the free edges touching the Село", () => {
    const game = newGame(3, {});
    const roads = setupRoads(game, at(0));

    expect(roads.length).toBeGreaterThanOrEqual(2);
    expect(roads.every((edge) => edgeCorners(edge).includes(at(0)))).toBe(true);
    expect(roads).toContain(side(0));
  });
});

describe("building", () => {
  test("a Пат leads on from your own pieces, never through another player's Село", () => {
    const game = newGame(3, {});
    game.settlements[at(0)] = 0;
    game.roads[side(0)] = 0;
    game.roads[side(1)] = 0;
    game.settlements[at(2)] = 1;

    const spots = buildSpots(game, 0, "road");
    expect(spots).toContain(side(5));
    expect(spots).not.toContain(side(0));
    expect(spots).not.toContain(side(2));
  });

  test("a Град goes only on your own Село", () => {
    const game = newGame(3, {});
    game.settlements[at(0)] = 0;
    game.settlements[at(3)] = 1;

    expect(buildSpots(game, 0, "city")).toEqual([at(0)]);
  });

  test("a Село needs your Пат, and none is left after five", () => {
    const game = newGame(3, {});
    game.settlements[at(0)] = 0;
    game.roads[side(0)] = 0;
    game.roads[side(1)] = 0;
    expect(buildSpots(game, 0, "settlement")).toEqual([at(2)]);

    for (const name of ["Осогово", "Шар Планина", "Злетово", "Маврово"]) game.settlements[hexCorners(hex(name))[0]!] = 0;
    expect(buildSpots(game, 0, "settlement")).toEqual([]);
  });

  test("names the cards still missing for a piece", () => {
    const hand = { wood: 1, wool: 0, wheat: 1, marble: 0, ore: 5 };
    expect(shortOf(hand, "settlement")).toEqual({ marble: 1, wool: 1 });
    expect(shortOf(hand, "city")).toEqual({ wheat: 1 });
    expect(shortOf({ ...hand, marble: 1 }, "road")).toEqual({});
  });
});

describe("the Невреме", () => {
  test("takes from each other player with a Село or Град on the Поле, once each", () => {
    const game = newGame(4, {});
    game.settlements[at(0)] = 1;
    game.cities[at(2)] = 1;
    game.settlements[at(4)] = 0;
    game.cities[at(3)] = 3;

    expect(stormVictims(game, 0, "Скопско Поле")).toEqual([1, 3]);
    expect(stormVictims(game, 0, "Осогово")).toEqual([]);
  });
});

describe("a steal", () => {
  test("shows thief and victim which card changed hands", () => {
    const before = { wood: 1, wool: 2, wheat: 0, marble: 0, ore: 1 };
    expect(cardTaken(before, { ...before, wool: 3 })).toBe("wool");
    expect(cardTaken(before, { ...before, ore: 0 })).toBe("ore");
    expect(cardTaken(before, before)).toBeUndefined();
  });
});
