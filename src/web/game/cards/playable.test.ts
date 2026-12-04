import { describe, expect, test } from "bun:test";
import type { GameView } from "../../../protocol";
import { hexCorners, hexEdges, hexes } from "../../../rules/board";
import { newGame } from "../../../rules/setup";
import { buyBlock, devCardHand, roadBuildingSpots } from "./playable";

const view = (change: Partial<GameView>) => ({ ...newGame(3, {}), points: [0, 0, 0], ...change }) as GameView;
const hex = hexes.find((h) => h.name === "Скопско Поле")!;
const at = (i: number) => hexCorners(hex)[i]!;
const side = (i: number) => hexEdges(hex)[i]!;
const empty = { wood: 0, wool: 0, wheat: 0, marble: 0, ore: 0 };

describe("the player's Развојни карти", () => {
  test("a card bought this turn shows but waits for a later turn; an older one of the same kind plays", () => {
    const game = view({ phase: "build", rolled: true, devCards: [["monopoly", "knight", "Стоби", "knight"], 0, 0], bought: ["knight", "monopoly"] });
    expect(devCardHand(game, 0)).toEqual({
      cards: [
        { card: "knight", count: 2, fresh: 1, playable: true },
        { card: "monopoly", count: 1, fresh: 1, playable: false, why: "Купена сега: се игра од следниот потег." },
      ],
      victoryPoints: ["Стоби"],
    });
  });

  test("before rolling only a Сонце plays", () => {
    const game = view({ phase: "roll", devCards: [["yearOfPlenty", "knight"], 0, 0] });
    expect(devCardHand(game, 0).cards).toEqual([
      { card: "knight", count: 1, fresh: 0, playable: true },
      { card: "yearOfPlenty", count: 1, fresh: 0, playable: false, why: "Се игра откако ќе фрлиш." },
    ]);
  });

  test("one card per turn, only your own turn, never while the Невреме moves", () => {
    const cards = [["roadBuilding"], ["knight"], 0] as GameView["devCards"];
    const played = devCardHand(view({ phase: "build", devCardPlayed: true, devCards: cards }), 0);
    expect(played.note).toBe("Веќе одигра карта во овој потег.");
    expect(played.cards[0]!.playable).toBe(false);

    const theirs = devCardHand(view({ phase: "build", devCards: cards }), 1);
    expect(theirs.note).toBe("Картите се играат кога си на ред.");
    expect(theirs.cards[0]!.playable).toBe(false);

    expect(devCardHand(view({ phase: "storm", devCards: cards }), 0).cards[0]!.playable).toBe(false);
  });
});

describe("Патна екипа", () => {
  test("the second Пат may lead on from the first", () => {
    const game = view({ settlements: { [at(0)]: 0 } });
    expect(roadBuildingSpots(game, 0, [])).not.toContain(side(1));
    const second = roadBuildingSpots(game, 0, [side(0)]);
    expect(second).toContain(side(1));
    expect(second).not.toContain(side(0));
  });

  test("with one Пат left there is no second", () => {
    const game = view({ settlements: { [at(0)]: 0 } });
    // 14 of the 15 Пат already on the board, away from Скопско Поле.
    const away = new Set(hexes.flatMap(hexEdges).filter((e) => !hexEdges(hex).includes(e)));
    for (const edge of [...away].slice(0, 14)) game.roads[edge] = 0;
    expect(roadBuildingSpots(game, 0, [])).toContain(side(0));
    expect(roadBuildingSpots(game, 0, [side(0)])).toEqual([]);
  });

  test("can't be played with nowhere to build a Пат", () => {
    const game = view({ phase: "build", devCards: [["roadBuilding"], 0, 0] });
    expect(devCardHand(game, 0).cards).toEqual([{ card: "roadBuilding", count: 1, fresh: 0, playable: false, why: "Нема каде да изградиш Пат." }]);
  });
});

describe("buying", () => {
  test("names the cards still missing, and says when the deck is empty", () => {
    expect(buyBlock(view({ deck: 3 }), { ...empty, ore: 1, wool: 2 })).toEqual({ short: { wheat: 1 } });
    expect(buyBlock(view({ deck: 3 }), { ...empty, ore: 1, wool: 1, wheat: 1 })).toBeUndefined();
    expect(buyBlock(view({ deck: 0 }), { ...empty, ore: 1, wool: 1, wheat: 1 })).toEqual({ empty: true });
  });
});
