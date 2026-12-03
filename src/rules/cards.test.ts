import { describe, expect, test } from "bun:test";
import { hexCorners, hexes } from "./board";
import { newGame } from "./setup";
import { buyDevCard, playKnight, playMonopoly, playYearOfPlenty } from "./cards";
import { endTurn, moveStorm, roll } from "./turn";

const corner = (name: string, i: number) => hexCorners(hexes.find((h) => h.name === name)!)[i]!;

const empty = { wood: 0, wool: 0, wheat: 0, marble: 0, ore: 0 };
const never = () => {
  throw new Error("no random draw expected");
};

/** A 3-player game, player 0 has rolled and holds `hand`. */
function rolled(hand: Partial<typeof empty> = {}) {
  const game = newGame(3, {});
  game.phase = "build";
  game.rolled = true;
  game.hands[0] = { ...empty, ...hand };
  return game;
}

describe("buying a Развојна карта", () => {
  test("the deck is 14 Сонце, 5 Знаменитост, 2 Патна екипа, 2 Берба, 2 Откуп", () => {
    const tally: Record<string, number> = {};
    for (const card of newGame(3, {}).deck) tally[card] = (tally[card] ?? 0) + 1;
    expect(tally).toEqual({ knight: 14, victoryPoint: 5, roadBuilding: 2, yearOfPlenty: 2, monopoly: 2 });
  });

  test("costs руда + волна + пченица and draws a random card from the deck", () => {
    const game = rolled({ ore: 1, wool: 1, wheat: 1, wood: 1 });
    game.deck = ["knight", "monopoly", "yearOfPlenty"];

    expect(buyDevCard(game, 0, () => 0.5)).toBe("monopoly");
    expect(game.deck).toEqual(["knight", "yearOfPlenty"]);
    expect(game.devCards[0]).toEqual(["monopoly"]);
    expect(game.hands[0]).toEqual({ ...empty, wood: 1 });
    expect(() => buyDevCard(game, 0, never)).toThrow("Not enough cards");
  });

  test("only after rolling, on your own turn, while the deck lasts", () => {
    const game = rolled({ ore: 2, wool: 2, wheat: 2 });
    game.hands[1] = { ...empty, ore: 1, wool: 1, wheat: 1 };
    expect(() => buyDevCard(game, 1, never)).toThrow("Not your turn");
    game.phase = "roll";
    expect(() => buyDevCard(game, 0, never)).toThrow("Not the time to buy");
    game.phase = "build";
    game.deck = [];
    expect(() => buyDevCard(game, 0, never)).toThrow("No cards left");
    expect(game.hands[0]).toEqual({ ...empty, ore: 2, wool: 2, wheat: 2 });
  });
});

describe("playing a Развојна карта", () => {
  test("never on the turn it was bought; on a later turn it plays", () => {
    const game = rolled({ ore: 1, wool: 1, wheat: 1 });
    game.deck = ["knight"];
    buyDevCard(game, 0, () => 0);
    expect(() => playKnight(game, 0)).toThrow("Bought this turn");

    for (const player of [0, 1, 2]) {
      if (player) roll(game, player, [1, 2]);
      endTurn(game, player);
    }
    playKnight(game, 0);
    expect(game.phase).toBe("storm");
    expect(game.devCards[0]).toEqual([]);
  });

  test("a card bought earlier plays even with a same kind bought this turn", () => {
    const game = rolled({ ore: 1, wool: 1, wheat: 1 });
    game.devCards[0] = ["knight"];
    game.deck = ["knight"];
    buyDevCard(game, 0, () => 0);
    playKnight(game, 0);
    expect(game.devCards[0]).toEqual(["knight"]);
  });

  test("at most one per turn, only your own, only cards you hold", () => {
    const game = rolled();
    game.devCards[0] = ["yearOfPlenty", "yearOfPlenty"];
    game.devCards[1] = ["yearOfPlenty"];
    expect(() => playYearOfPlenty(game, 1, ["wood", "ore"])).toThrow("Not your turn");
    expect(() => playMonopoly(game, 0, "wood")).toThrow("You don't have that card");

    playYearOfPlenty(game, 0, ["wood", "ore"]);
    expect(() => playYearOfPlenty(game, 0, ["wood", "ore"])).toThrow("One Развојна карта per turn");
  });

  test("only a Сонце may be played before rolling", () => {
    const game = rolled();
    game.phase = "roll";
    game.rolled = false;
    game.devCards[0] = ["yearOfPlenty", "knight"];
    expect(() => playYearOfPlenty(game, 0, ["wood", "ore"])).toThrow("Not the time to play that card");
    playKnight(game, 0);
    expect(game.phase).toBe("storm");
  });
});

describe("Сонце", () => {
  test("before rolling: moves the Невреме and takes a card, nobody discards, then the roll follows", () => {
    const game = rolled();
    game.phase = "roll";
    game.rolled = false;
    game.devCards[0] = ["knight"];
    game.settlements[corner("Пелагонија", 0)] = 1;
    game.hands[1] = { ...empty, wood: 9 };

    playKnight(game, 0);
    expect(game.toDiscard).toEqual([0, 0, 0]);
    moveStorm(game, 0, "Пелагонија", 1, () => 0);
    expect(game.hands[0]).toEqual({ ...empty, wood: 1 });
    expect(game.hands[1]).toEqual({ ...empty, wood: 8 });
    expect(game).toMatchObject({ phase: "roll", storm: "Пелагонија", knights: [1, 0, 0] });
    roll(game, 0, [1, 2]);
    expect(game.phase).toBe("build");
  });

  test("after rolling, the turn goes on", () => {
    const game = rolled();
    game.devCards[0] = ["knight"];
    playKnight(game, 0);
    moveStorm(game, 0, "Дојранско Езеро", undefined, never);
    expect(game.phase).toBe("build");
  });
});

describe("Берба", () => {
  test("takes any 2 resources from the bank, the same one twice if it likes", () => {
    const game = rolled({ wood: 1 });
    game.devCards[0] = ["yearOfPlenty"];
    playYearOfPlenty(game, 0, ["ore", "ore"]);
    expect(game.hands[0]).toEqual({ ...empty, wood: 1, ore: 2 });
    expect(game.devCards[0]).toEqual([]);
  });

  test("not more than the bank holds", () => {
    const game = rolled();
    game.devCards[0] = ["yearOfPlenty"];
    game.hands[1] = { ...empty, ore: 18 };
    expect(() => playYearOfPlenty(game, 0, ["ore", "ore"])).toThrow("The bank is out of that");
    expect(game.devCards[0]).toEqual(["yearOfPlenty"]);
    playYearOfPlenty(game, 0, ["ore", "wool"]);
    expect(game.hands[0]).toEqual({ ...empty, ore: 1, wool: 1 });
  });
});

describe("Откуп", () => {
  test("every other player hands over all their cards of the named resource", () => {
    const game = rolled({ wool: 1 });
    game.devCards[0] = ["monopoly"];
    game.hands[1] = { ...empty, wool: 3, ore: 2 };
    game.hands[2] = { ...empty, wool: 2 };
    playMonopoly(game, 0, "wool");
    expect(game.hands).toEqual([{ ...empty, wool: 6 }, { ...empty, ore: 2 }, empty]);
    expect(game.devCards[0]).toEqual([]);
  });
});
