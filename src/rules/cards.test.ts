import { describe, expect, test } from "bun:test";
import { edges, hexCorners, hexEdges, hexes } from "./board";
import { newGame } from "./setup";
import { buyDevCard, playKnight, playMonopoly, playRoadBuilding, playYearOfPlenty } from "./cards";
import { build, endTurn, moveStorm, roll } from "./turn";

const hex = (name: string) => hexes.find((h) => h.name === name)!;
const corner = (name: string, i: number) => hexCorners(hex(name))[i]!;
// Side i of a Поле runs from its corner i to corner i + 1.
const side = (name: string, i: number) => hexEdges(hex(name))[i]!;
// Corners far from Скопско Поле and from each other.
const far = ["Осогово", "Шар Планина", "Злетово", "Маврово"].map((name) => corner(name, 0));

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
  test("the deck is 14 Сонце, the 5 Знаменитости (each a real landmark), 2 Патна екипа, 2 Берба, 2 Откуп", () => {
    const tally: Record<string, number> = {};
    for (const card of newGame(3, {}).deck) tally[card] = (tally[card] ?? 0) + 1;
    expect(tally).toEqual({
      knight: 14,
      "Самуилова тврдина": 1,
      "Стоби": 1,
      "Кокино": 1,
      "Маркови Кули": 1,
      "Камен мост": 1,
      roadBuilding: 2,
      yearOfPlenty: 2,
      monopoly: 2,
    });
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
    expect(game).toMatchObject({ phase: "storm" });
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
    expect(game).toMatchObject({ phase: "storm", toDiscard: [0, 0, 0] });
    moveStorm(game, 0, "Пелагонија", 1, () => 0);
    expect(game.hands[0]).toEqual({ ...empty, wood: 1 });
    expect(game.hands[1]).toEqual({ ...empty, wood: 8 });
    expect(game).toMatchObject({ phase: "roll", storm: "Пелагонија", knights: [1, 0, 0] });
    roll(game, 0, [1, 2]);
    expect(game).toMatchObject({ phase: "build" });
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

  test("takes exactly 2: fewer or more is refused and keeps the card", () => {
    const game = rolled();
    game.devCards[0] = ["yearOfPlenty"];
    const asks = [[], ["ore"], ["ore", "ore", "ore"], ["ore", "ore", "ore", "ore", "ore", "wheat", "wheat"]];
    for (const ask of asks) {
      expect(() => playYearOfPlenty(game, 0, ask as never)).toThrow("Take 2 resources");
    }
    expect(game.hands[0]).toEqual(empty);
    expect(game.devCards[0]).toEqual(["yearOfPlenty"]);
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

describe("Патна екипа", () => {
  test("builds 2 Пат for free, the second may lead on from the first", () => {
    const game = rolled();
    game.devCards[0] = ["roadBuilding"];
    game.settlements[corner("Скопско Поле", 0)] = 0;

    playRoadBuilding(game, 0, [side("Скопско Поле", 0), side("Скопско Поле", 1)]);
    expect(game.roads).toEqual({ [side("Скопско Поле", 0)]: 0, [side("Скопско Поле", 1)]: 0 });
    expect(game.hands[0]).toEqual(empty);
    expect(game.devCards[0]).toEqual([]);
  });

  test("an illegal Пат places neither and keeps the card", () => {
    const game = rolled();
    game.devCards[0] = ["roadBuilding"];
    game.settlements[corner("Скопско Поле", 0)] = 0;

    expect(() => playRoadBuilding(game, 0, [side("Скопско Поле", 0), side("Скопско Поле", 2)])).toThrow(
      "Not connected to your Пат",
    );
    expect(game.roads).toEqual({});
    expect(game.devCards[0]).toEqual(["roadBuilding"]);
    expect(() => playRoadBuilding(game, 0, [])).toThrow("Build 1 or 2 Пат");
  });

  test("1 Пат only when no second one fits", () => {
    const game = rolled();
    game.devCards[0] = ["roadBuilding"];
    game.settlements[corner("Скопско Поле", 0)] = 0;
    expect(() => playRoadBuilding(game, 0, [side("Скопско Поле", 0)])).toThrow("Build 2 Пат");
    expect(game.roads).toEqual({});
    expect(game.devCards[0]).toEqual(["roadBuilding"]);

    // 14 of 15 Пат already out elsewhere: the last one goes alone.
    const away = edges.filter((edge) => !hexEdges(hex("Скопско Поле")).includes(edge)).slice(0, 14);
    for (const edge of away) game.roads[edge] = 0;
    playRoadBuilding(game, 0, [side("Скопско Поле", 0)]);
    expect(game.roads[side("Скопско Поле", 0)]).toBe(0);
    expect(game.devCards[0]).toEqual([]);
  });
});

describe("Знаменитост", () => {
  test("is worth a point at once: buying the 10th point wins in the middle of the turn", () => {
    const game = rolled({ ore: 1, wool: 1, wheat: 1 });
    for (const c of far) game.cities[c] = 0;
    game.devCards[0] = ["Стоби"];
    game.deck = ["Кокино"];

    buyDevCard(game, 0, () => 0);
    expect(game).toMatchObject({ phase: "over", current: 0 });
  });

  test("hidden Знаменитости count when a building brings the total to 10", () => {
    const game = rolled({ wood: 1, marble: 1, wool: 1, wheat: 1 });
    for (const c of far.slice(0, 3)) game.cities[c] = 0;
    game.settlements[corner("Скопско Поле", 0)] = 0;
    game.roads[side("Скопско Поле", 1)] = 0;
    game.devCards[0] = ["Стоби", "Камен мост"];

    build(game, 0, "settlement", corner("Скопско Поле", 2));
    expect(game).toMatchObject({ phase: "over", current: 0 });
  });

  test("9 points, a Знаменитост included, do not win", () => {
    const game = rolled({ wood: 1, marble: 1, wool: 1, wheat: 1 });
    for (const c of far.slice(0, 3)) game.cities[c] = 0;
    game.settlements[corner("Скопско Поле", 0)] = 0;
    game.roads[side("Скопско Поле", 1)] = 0;
    game.devCards[0] = ["Кокино", "knight"];

    build(game, 0, "settlement", corner("Скопско Поле", 2));
    expect(game.phase).toBe("build");
  });
});
