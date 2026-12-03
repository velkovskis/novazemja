import { describe, expect, test } from "bun:test";
import { hexCorners, hexEdges, hexes } from "./board";
import { newGame, placeSetup } from "./setup";

const hex = (name: string) => hexes.find((h) => h.name === name)!;
// The N corners of all Полиња are pairwise apart, so each is a legal spot; side NE starts at corner N.
const northOf = (name: string) => [hexCorners(hex(name))[0]!, hexEdges(hex(name))[0]!] as const;
const spots = ["Осогово", "Шар Планина", "Злетово", "Маврово", "Бучим", "Пелагонија", "Кожув", "Сивец"].map(northOf);

describe("setup order", () => {
  test("3 players place 1, 2, 3, 3, 2, 1, then player 1's turn starts", () => {
    const game = newGame(3, {});
    const order = [0, 1, 2, 2, 1, 0];

    order.forEach((player, i) => {
      expect(game).toMatchObject({ phase: "setup", current: player });
      placeSetup(game, player, ...spots[i]!);
    });
    expect(game).toMatchObject({ phase: "roll", current: 0 });
  });

  test("4 players place 1, 2, 3, 4, 4, 3, 2, 1, then player 1's turn starts", () => {
    const game = newGame(4, {});
    const order = [0, 1, 2, 3, 3, 2, 1, 0];

    order.forEach((player, i) => {
      expect(game).toMatchObject({ phase: "setup", current: player });
      placeSetup(game, player, ...spots[i]!);
    });
    expect(game).toMatchObject({ phase: "roll", current: 0 });
  });

  test("rejects a player placing out of turn, and setup moves once setup is over", () => {
    const game = newGame(3, {});
    expect(() => placeSetup(game, 1, ...spots[0]!)).toThrow();

    [0, 1, 2, 2, 1, 0].forEach((player, i) => placeSetup(game, player, ...spots[i]!));
    expect(() => placeSetup(game, 0, ...spots[6]!)).toThrow();
  });
});

describe("setup placement", () => {
  const [north, northEast] = hexCorners(hex("Скопско Поле"));
  const [sideNE, sideE, , , sideW] = hexEdges(hex("Скопско Поле"));

  test("rejects a Село on a corner that already has a building", () => {
    const game = newGame(3, {});
    placeSetup(game, 0, north!, sideNE!);

    expect(() => placeSetup(game, 1, north!, sideNE!)).toThrow();
  });

  test("rejects a Село on a corner next to another building", () => {
    const game = newGame(3, {});
    placeSetup(game, 0, north!, sideNE!);

    expect(() => placeSetup(game, 1, northEast!, sideE!)).toThrow();
    expect(game.current).toBe(1);
    expect(game.settlements).toEqual({ [north!]: 0 });
  });

  test("rejects a Село or Пат off the map", () => {
    const game = newGame(3, {});

    expect(() => placeSetup(game, 0, "99,99", sideNE!)).toThrow("Not on the map");
    expect(() => placeSetup(game, 0, north!, [north!, "99,99"].sort().join("|"))).toThrow("Not on the map");
  });

  test("rejects a Пат that does not touch the Село just placed", () => {
    const game = newGame(3, {});

    expect(() => placeSetup(game, 0, north!, sideW!)).toThrow();
    expect(game.settlements).toEqual({});
  });
});

describe("starting resources", () => {
  test("each second Село gives one resource per producing Поле it touches, and an Езеро gives nothing", () => {
    const game = newGame(3, {});
    placeSetup(game, 0, ...northOf("Осогово"));
    placeSetup(game, 1, ...northOf("Злетово"));
    placeSetup(game, 2, ...northOf("Маврово"));
    const empty = { wood: 0, wool: 0, wheat: 0, marble: 0, ore: 0 };
    expect(game.hands).toEqual([empty, empty, empty]);

    // Between Пелагонија, Кичевско and Охридско Езеро.
    const pelagonija = hex("Пелагонија");
    placeSetup(game, 2, hexCorners(pelagonija)[5]!, hexEdges(pelagonija)[5]!);
    // Between Кожув, Бучим and Струмичко.
    placeSetup(game, 1, ...northOf("Кожув"));
    // Between Скопско Поле, Шар Планина and Кумановско.
    placeSetup(game, 0, ...northOf("Скопско Поле"));

    expect(game.hands).toEqual([
      { ...empty, wheat: 2, wool: 1 },
      { ...empty, wood: 1, ore: 1, wheat: 1 },
      { ...empty, wheat: 1, wool: 1 },
    ]);
  });

  test("the second Село reports what each Поле paid, by name, for the log", () => {
    const game = newGame(3, {});
    expect(placeSetup(game, 0, ...northOf("Осогово"))).toEqual([]);
    placeSetup(game, 1, ...northOf("Злетово"));
    placeSetup(game, 2, ...northOf("Маврово"));

    const pelagonija = hex("Пелагонија");
    const paid = placeSetup(game, 2, hexCorners(pelagonija)[5]!, hexEdges(pelagonija)[5]!);

    expect(paid).toEqual([
      { hex: "Кичевско", player: 2, resource: "wool", amount: 1 },
      { hex: "Пелагонија", player: 2, resource: "wheat", amount: 1 },
    ]);
  });
});
