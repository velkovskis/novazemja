import { describe, expect, test } from "bun:test";
import { hexCorners, hexEdges, hexes } from "./board";
import { roadLength } from "./awards";
import { playKnight } from "./cards";
import { newGame, type Game } from "./setup";
import { build, endTurn, moveStorm } from "./turn";

const hex = (name: string) => hexes.find((h) => h.name === name)!;
const corner = (name: string, i: number) => hexCorners(hex(name))[i]!;
/**
 * The zigzag along the top of Полиња that sit side by side, west to east: each Поле's NW then NE side
 * (side 5 runs from its NW corner to its N corner, side 0 from N to NE, which is the next Поле's NW).
 */
const topLine = (...names: string[]) => names.flatMap((name) => [hexEdges(hex(name))[5]!, hexEdges(hex(name))[0]!]);
const plenty = { wood: 9, wool: 9, wheat: 9, marble: 9, ore: 9 };
// The S corners of the bottom row: away from every line below.
const far = ["Пелагонија", "Мариово", "Кожув", "Дојранско Езеро"].map((name) => corner(name, 3));

/** A 3-player game, `player`'s turn after the roll, with plenty of cards. */
function building(player = 0) {
  const game = newGame(3, {});
  game.phase = "build";
  game.rolled = true;
  game.current = player;
  game.hands[player] = { ...plenty };
  return game;
}
const lay = (game: Game, player: number, roads: string[]) => {
  for (const road of roads) game.roads[road] = player;
};

// Player 0's line along the top of the Скопско Поле row, broken by a Село on Скопско Поле's N corner.
const row1 = topLine("Горна Бањица", "Скопско Поле", "Овче Поле", "Брегалница");
const breakCorner = corner("Скопско Поле", 0);
// Player 1 reaches that corner from the north: Шар Планина's SE side ends at its S corner, Скопско Поле's N.
const toBreak = hexEdges(hex("Шар Планина"))[2]!;
// Lines of 5 for players 1 and 2, along the next two rows.
const row2 = topLine("Маврово", "Кичевско", "Сивец");
const row3 = topLine("Охридско Езеро", "Пелагонија", "Мариово").slice(0, 5);

describe("Најдолг пат", () => {
  test("goes to the first line of 5, then only to a strictly longer one", () => {
    const game = building();
    game.settlements[corner("Горна Бањица", 5)] = 0;
    lay(game, 0, row1.slice(0, 3));
    build(game, 0, "road", row1[3]!);
    expect(game.longestRoad).toBeNull();
    build(game, 0, "road", row1[4]!);
    expect(game.longestRoad).toBe(0);

    endTurn(game, 0);
    game.phase = "build";
    game.hands[1] = { ...plenty };
    game.settlements[corner("Маврово", 5)] = 1;
    lay(game, 1, row2.slice(0, 4));
    build(game, 1, "road", row2[4]!);
    expect(game.longestRoad).toBe(0);
    build(game, 1, "road", row2[5]!);
    expect(game.longestRoad).toBe(1);
  });

  test("a Село breaking the holder's line hands it to the one player now longest", () => {
    const game = building(1);
    lay(game, 0, row1.slice(0, 6));
    lay(game, 2, row3);
    game.roads[toBreak] = 1;
    game.longestRoad = 0;

    build(game, 1, "settlement", breakCorner);
    expect(game.longestRoad).toBe(2);
  });

  test("a Село breaking the holder's line, leaving several tied for longest: nobody holds it", () => {
    const game = building(1);
    lay(game, 0, row1.slice(0, 6));
    lay(game, 1, row2.slice(0, 5));
    lay(game, 2, row3);
    game.roads[toBreak] = 1;
    game.longestRoad = 0;

    build(game, 1, "settlement", breakCorner);
    expect(game.longestRoad).toBeNull();
  });

  test("a Село breaking the holder's line, the holder still among those tied for longest: they keep it", () => {
    const game = building(1);
    lay(game, 0, row1);
    lay(game, 2, row3);
    game.roads[toBreak] = 1;
    game.longestRoad = 0;

    build(game, 1, "settlement", breakCorner);
    expect([roadLength(game, 0), roadLength(game, 2)]).toEqual([5, 5]);
    expect(game.longestRoad).toBe(0);
  });

  test("a line broken below 5 with nobody else at 5: nobody holds it", () => {
    const game = building(1);
    lay(game, 0, row1.slice(0, 6));
    game.roads[toBreak] = 1;
    game.longestRoad = 0;

    build(game, 1, "settlement", breakCorner);
    expect(game.longestRoad).toBeNull();
  });

  test("its 2 points win at once", () => {
    const game = building();
    for (const c of far) game.cities[c] = 0;
    game.settlements[corner("Горна Бањица", 5)] = 0;
    lay(game, 0, row1.slice(0, 4));

    build(game, 0, "road", row1[4]!);
    expect(game).toMatchObject({ phase: "over", current: 0 });
  });

  test("taken by someone else's Село on another turn, its points win when that player's turn comes", () => {
    const game = building(1);
    for (const c of far) game.cities[c] = 2;
    lay(game, 0, row1.slice(0, 6));
    lay(game, 2, row3);
    game.roads[toBreak] = 1;
    game.longestRoad = 0;

    build(game, 1, "settlement", breakCorner);
    expect(game.phase).toBe("build");
    endTurn(game, 1);
    expect(game).toMatchObject({ phase: "over", current: 2 });
  });
});

describe("Сончева страна", () => {
  /** Player 0 holds a Сонце bought on an earlier turn; `played` is how many each player has played. */
  function knighted(played: number[]) {
    const game = building();
    game.devCards[0] = ["knight"];
    game.knights = played;
    return game;
  }
  const playOne = (game: Game) => {
    playKnight(game, 0);
    moveStorm(game, 0, "Дојранско Езеро", undefined, Math.random);
  };

  test("goes to the first player to play 3 Сонце", () => {
    const game = knighted([2, 2, 0]);
    playOne(game);
    expect(game.largestArmy).toBe(0);
  });

  test("passes only to a player who has played strictly more", () => {
    const tied = knighted([2, 3, 0]);
    tied.largestArmy = 1;
    playOne(tied);
    expect(tied.largestArmy).toBe(1);

    const more = knighted([3, 3, 0]);
    more.largestArmy = 1;
    playOne(more);
    expect(more.largestArmy).toBe(0);
  });

  test("its 2 points win at once", () => {
    const game = knighted([2, 0, 0]);
    for (const c of far) game.cities[c] = 0;
    playKnight(game, 0);
    expect(game).toMatchObject({ phase: "over", current: 0 });
  });
});
