import { describe, expect, test } from "bun:test";
import { edges, hexCorners, hexEdges, hexes } from "./board";
import { newGame } from "./setup";
import { build, discard, endTurn, moveStorm, roll, type Piece } from "./turn";

const hex = (name: string) => hexes.find((h) => h.name === name)!;
const corner = (name: string, i: number) => hexCorners(hex(name))[i]!;
const empty = { wood: 0, wool: 0, wheat: 0, marble: 0, ore: 0 };

/** A 3-player game past setup, player 0 to roll. */
function started(numbers: Record<string, number> = {}) {
  const game = newGame(3, numbers);
  game.phase = "roll";
  return game;
}

describe("production", () => {
  test("a Поле with the rolled number pays 1 to each Село and 2 to each Град on it, naming the Поле", () => {
    const game = started({ Пелагонија: 8, Мариово: 6 });
    game.settlements[corner("Пелагонија", 0)] = 0;
    game.cities[corner("Пелагонија", 3)] = 1;
    game.settlements[corner("Мариово", 0)] = 2;

    expect(roll(game, 0, [3, 5])).toEqual([
      { hex: "Пелагонија", player: 0, resource: "wheat", amount: 1 },
      { hex: "Пелагонија", player: 1, resource: "wheat", amount: 2 },
    ]);
    expect(game.hands).toEqual([{ ...empty, wheat: 1 }, { ...empty, wheat: 2 }, empty]);
    expect(game.phase).toBe("build");
  });

  test("a Поле under the Невреме pays nothing", () => {
    const game = started({ Пелагонија: 8 });
    game.settlements[corner("Пелагонија", 0)] = 0;
    game.storm = "Пелагонија";

    expect(roll(game, 0, [4, 4])).toEqual([]);
    expect(game.hands[0]).toEqual(empty);
  });

  test("only the current player rolls, once per turn", () => {
    const game = started();
    expect(() => roll(game, 1, [1, 2])).toThrow("Not your turn");
    roll(game, 0, [1, 2]);
    expect(() => roll(game, 0, [1, 2])).toThrow();
  });
});

describe("bank supply of 19 per resource", () => {
  test("if the bank can't pay everyone owed a resource, nobody gets it; other resources still pay", () => {
    const game = started({ Пелагонија: 8, Мариово: 8 });
    game.hands[2]!.wheat = 17;
    game.settlements[corner("Пелагонија", 0)] = 0;
    game.cities[corner("Пелагонија", 3)] = 1;
    game.settlements[corner("Мариово", 0)] = 0;

    expect(roll(game, 0, [4, 4])).toEqual([{ hex: "Мариово", player: 0, resource: "marble", amount: 1 }]);
    expect(game.hands).toEqual([{ ...empty, marble: 1 }, empty, { ...empty, wheat: 17 }]);
  });

  test("a single player owed more than the bank has gets what remains", () => {
    const game = started({ Пелагонија: 8 });
    game.hands[2]!.wheat = 18;
    game.cities[corner("Пелагонија", 3)] = 1;

    expect(roll(game, 0, [4, 4])).toEqual([{ hex: "Пелагонија", player: 1, resource: "wheat", amount: 1 }]);
    expect(game.hands[1]).toEqual({ ...empty, wheat: 1 });
  });
});

describe("rolling a 7", () => {
  test("pays nothing; players with 8 and 9 cards discard 4, with 7 cards none", () => {
    const game = started({ Пелагонија: 7 });
    game.settlements[corner("Пелагонија", 0)] = 0;
    game.hands = [{ ...empty, wood: 7 }, { ...empty, wood: 4, ore: 4 }, { ...empty, wool: 9 }];

    expect(roll(game, 0, [3, 4])).toEqual([]);
    expect(game).toMatchObject({ phase: "discard", toDiscard: [0, 4, 4] });
    expect(() => discard(game, 0, { wood: 3 })).toThrow("Nothing to discard");
    expect(() => discard(game, 1, { wood: 3 })).toThrow("Discard exactly 4");
    expect(() => discard(game, 1, { wood: 5, ore: -1 })).toThrow();
    expect(() => discard(game, 2, { wood: 4 })).toThrow();

    discard(game, 2, { wool: 4 });
    expect(game).toMatchObject({ phase: "discard", toDiscard: [0, 4, 0] });
    discard(game, 1, { wood: 3, ore: 1 });
    expect(game).toMatchObject({ phase: "storm", toDiscard: [0, 0, 0] });
    expect(game.hands).toEqual([{ ...empty, wood: 7 }, { ...empty, wood: 1, ore: 3 }, { ...empty, wool: 5 }]);
  });

  test("with nobody over 7 cards, goes straight to moving the Невреме", () => {
    const game = started();
    roll(game, 0, [6, 1]);
    expect(game.phase).toBe("storm");
  });
});

describe("moving the Невреме after a 7", () => {
  /** Player 0 rolled a 7; nobody discards. */
  function stormy() {
    const game = started();
    roll(game, 0, [3, 4]);
    return game;
  }
  const never = () => {
    throw new Error("no card to take");
  };

  test("may go onto an Езеро, but not stay where it is", () => {
    const game = stormy();
    expect(() => moveStorm(game, 0, "Охридско Езеро", undefined, never)).toThrow();
    expect(() => moveStorm(game, 1, "Дојранско Езеро", undefined, never)).toThrow("Not your turn");

    moveStorm(game, 0, "Дојранско Езеро", undefined, never);
    expect(game).toMatchObject({ phase: "build", storm: "Дојранско Езеро" });
  });

  test("takes one random card from a chosen player with a building on that Поле", () => {
    const game = stormy();
    game.settlements[corner("Пелагонија", 0)] = 1;
    game.cities[corner("Пелагонија", 3)] = 2;
    game.settlements[corner("Пелагонија", 1)] = 0;
    game.hands[1] = { ...empty, wood: 1, ore: 1 };

    expect(() => moveStorm(game, 0, "Пелагонија", undefined, never)).toThrow();
    expect(() => moveStorm(game, 0, "Пелагонија", 0, never)).toThrow();
    expect(() => moveStorm(game, 0, "Мариово", 2, never)).toThrow();

    moveStorm(game, 0, "Пелагонија", 1, () => 0.99);
    expect(game.hands).toEqual([{ ...empty, ore: 1 }, { ...empty, wood: 1 }, empty]);
    expect(game).toMatchObject({ phase: "build", storm: "Пелагонија" });
  });

  test("taking from a player with no cards takes nothing", () => {
    const game = stormy();
    game.settlements[corner("Пелагонија", 0)] = 1;

    moveStorm(game, 0, "Пелагонија", 1, never);
    expect(game.hands).toEqual([empty, empty, empty]);
    expect(game.phase).toBe("build");
  });
});

describe("building", () => {
  const at = (i: number) => corner("Скопско Поле", i);
  // Side i of Скопско Поле runs from corner i to corner i + 1.
  const side = (i: number) => hexEdges(hex("Скопско Поле"))[i]!;
  // Corners far from Скопско Поле and from each other.
  const far = ["Осогово", "Шар Планина", "Злетово", "Маврово"].map((name) => corner(name, 0));

  /** Player 0's turn, after the roll, holding `hand`. */
  function building(hand: Partial<typeof empty> = { wood: 19, wool: 19, wheat: 19, marble: 19, ore: 19 }) {
    const game = started();
    game.phase = "build";
    game.hands[0] = { ...empty, ...hand };
    return game;
  }

  test("only after rolling, on your own turn", () => {
    const game = started();
    game.settlements[at(0)] = 0;
    expect(() => build(game, 0, "road", side(0))).toThrow("Not the time to build");
    game.phase = "build";
    expect(() => build(game, 1, "road", side(0))).toThrow("Not your turn");
  });

  test("rejects a piece that doesn't exist, without taking cards", () => {
    const game = building();
    game.settlements[at(0)] = 0;
    expect(() => build(game, 0, "constructor" as Piece, at(0))).toThrow("No such piece");
    expect(game.settlements).toEqual({ [at(0)]: 0 });
    expect(game.hands[0]).toEqual({ wood: 19, wool: 19, wheat: 19, marble: 19, ore: 19 });
  });

  test("a Пат costs дрво + мермер and connects to your own Пат or building, not through someone else's", () => {
    const game = building({ wood: 2, marble: 2 });
    game.settlements[at(0)] = 0;
    game.settlements[at(2)] = 1;

    build(game, 0, "road", side(0));
    build(game, 0, "road", side(1));
    expect(game.roads).toEqual({ [side(0)]: 0, [side(1)]: 0 });
    expect(game.hands[0]).toEqual(empty);
    expect(() => build(game, 0, "road", side(2))).toThrow("Not connected to your Пат");
    expect(() => build(game, 0, "road", side(5))).toThrow("Not enough cards");
    expect(() => build(game, 0, "road", side(0))).toThrow("Taken");
  });

  test("a Село costs дрво + мермер + волна + пченица, touches your Пат and keeps one corner from any building", () => {
    const game = building({ wood: 1, marble: 1, wool: 1, wheat: 1 });
    game.settlements[at(0)] = 0;
    game.roads[side(0)] = 0;
    game.roads[side(1)] = 0;

    expect(() => build(game, 0, "settlement", at(1))).toThrow("Too close to a building");
    expect(() => build(game, 0, "settlement", at(4))).toThrow("Not connected to your Пат");
    build(game, 0, "settlement", at(2));
    expect(game.settlements).toEqual({ [at(0)]: 0, [at(2)]: 0 });
    expect(game.hands[0]).toEqual(empty);
  });

  test("a Град costs 2 пченица + 3 руда and replaces your own Село", () => {
    const game = building({ wheat: 2, ore: 3 });
    game.settlements[at(0)] = 0;
    game.settlements[at(2)] = 1;

    expect(() => build(game, 0, "city", at(2))).toThrow("Upgrade your own Село");
    expect(() => build(game, 0, "city", at(3))).toThrow("Upgrade your own Село");
    build(game, 0, "city", at(0));
    expect(game.settlements).toEqual({ [at(2)]: 1 });
    expect(game.cities).toEqual({ [at(0)]: 0 });
    expect(game.hands[0]).toEqual(empty);
  });

  test("each player has 15 Пат", () => {
    const game = building();
    game.settlements[at(0)] = 0;
    const elsewhere = edges.filter((edge) => !hexEdges(hex("Скопско Поле")).includes(edge)).slice(-14);
    for (const edge of elsewhere) game.roads[edge] = 0;

    build(game, 0, "road", side(0));
    expect(() => build(game, 0, "road", side(1))).toThrow("No pieces left");
  });

  test("each player has 5 Село", () => {
    const game = building();
    for (const corner of far) game.settlements[corner] = 0;
    for (const i of [1, 2, 3]) game.roads[side(i)] = 0;

    build(game, 0, "settlement", at(2));
    expect(() => build(game, 0, "settlement", at(4))).toThrow("No pieces left");
  });

  test("each player has 4 Град", () => {
    const game = building();
    for (const corner of far.slice(0, 3)) game.cities[corner] = 0;
    for (const corner of [at(0), at(2)]) game.settlements[corner] = 0;

    build(game, 0, "city", at(0));
    expect(() => build(game, 0, "city", at(2))).toThrow("No pieces left");
  });

  test("reaching 10 points ends the game at once, in the middle of the turn", () => {
    const game = building();
    for (const corner of far) game.cities[corner] = 0;
    game.settlements[at(0)] = 0;
    game.roads[side(1)] = 0;

    build(game, 0, "settlement", at(2));
    expect(game).toMatchObject({ phase: "over", current: 0 });
    expect(() => build(game, 0, "road", side(2))).toThrow();
    expect(() => endTurn(game, 0)).toThrow();
  });
});

describe("ending the turn", () => {
  test("passes the dice to the next player, after the last back to the first", () => {
    const game = started();
    expect(() => endTurn(game, 0)).toThrow();
    for (const player of [0, 1, 2]) {
      roll(game, player, [1, 2]);
      endTurn(game, player);
    }
    expect(game).toMatchObject({ phase: "roll", current: 0 });
  });
});
