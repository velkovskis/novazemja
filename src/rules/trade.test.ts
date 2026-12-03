import { describe, expect, test } from "bun:test";
import { hexCorners, hexEdges, hexes } from "./board";
import { newGame } from "./setup";
import { answerOffer, closeTrade, offerTrade } from "./trade";
import { build, endTurn } from "./turn";

const empty = { wood: 0, wool: 0, wheat: 0, marble: 0, ore: 0 };
const hex = (name: string) => hexes.find((h) => h.name === name)!;
const corner = (name: string, i: number) => hexCorners(hex(name))[i]!;

/** A 3-player game in player 0's trade-and-build phase. */
function trading() {
  const game = newGame(3, {});
  game.phase = "build";
  return game;
}

describe("offers", () => {
  test("the current player trades with one of the players who accepted", () => {
    const game = trading();
    game.hands = [{ ...empty, wood: 2 }, { ...empty, ore: 1 }, { ...empty, ore: 1 }];

    offerTrade(game, 0, { wood: 2 }, { ore: 1 });
    answerOffer(game, 1, true);
    answerOffer(game, 2, true);
    closeTrade(game, 0, 2);

    expect(game.hands).toEqual([{ ...empty, ore: 1 }, { ...empty, ore: 1 }, { ...empty, wood: 2 }]);
    expect(game.offer).toBeUndefined();
  });

  test("a player who declined cannot be picked; nobody trades until the current player picks", () => {
    const game = trading();
    game.hands = [{ ...empty, wood: 1 }, { ...empty, ore: 1 }, { ...empty, ore: 1 }];

    offerTrade(game, 0, { wood: 1 }, { ore: 1 });
    answerOffer(game, 1, false);
    expect(game.offer).toMatchObject({ accepted: [], declined: [1] });
    expect(() => closeTrade(game, 0, 1)).toThrow("That player did not accept");
    expect(() => closeTrade(game, 0, 2)).toThrow("That player did not accept");
    expect(game.hands).toEqual([{ ...empty, wood: 1 }, { ...empty, ore: 1 }, { ...empty, ore: 1 }]);
  });

  test("a player may change their answer until the trade is made", () => {
    const game = trading();
    game.hands = [{ ...empty, wood: 1 }, { ...empty, ore: 1 }, empty];

    offerTrade(game, 0, { wood: 1 }, { ore: 1 });
    answerOffer(game, 1, true);
    answerOffer(game, 1, false);
    expect(game.offer).toMatchObject({ accepted: [], declined: [1] });
    answerOffer(game, 1, true);
    expect(game.offer).toMatchObject({ accepted: [1], declined: [] });
  });

  test("only the current player offers and picks, and only after rolling", () => {
    const game = trading();
    game.hands = [{ ...empty, wood: 1 }, { ...empty, wood: 1, ore: 1 }, empty];

    expect(() => offerTrade(game, 1, { wood: 1 }, { ore: 1 })).toThrow("Not your turn");
    game.phase = "roll";
    expect(() => offerTrade(game, 0, { wood: 1 }, { ore: 1 })).toThrow("Not the time to trade");
    game.phase = "build";
    offerTrade(game, 0, { wood: 1 }, { ore: 1 });
    answerOffer(game, 1, true);
    expect(() => closeTrade(game, 1, 1)).toThrow("Not your turn");
    expect(() => answerOffer(game, 0, true)).toThrow("You made this offer");
  });

  test("there is nothing to answer without an open offer", () => {
    const game = trading();
    expect(() => answerOffer(game, 1, true)).toThrow("No open offer");
    expect(() => closeTrade(game, 0, 1)).toThrow("No open offer");
  });

  test("an offer gives and gets real cards the current player holds, never the same resource both ways", () => {
    const game = trading();
    game.hands[0] = { ...empty, wood: 2 };

    expect(() => offerTrade(game, 0, { wood: 3 }, { ore: 1 })).toThrow("You don't have those cards");
    expect(() => offerTrade(game, 0, { wood: -1 }, { ore: 1 })).toThrow("You don't have those cards");
    expect(() => offerTrade(game, 0, { wood: 0.5 }, { ore: 1 })).toThrow("You don't have those cards");
    expect(() => offerTrade(game, 0, { gold: 1 } as never, { ore: 1 })).toThrow("You don't have those cards");
    expect(() => offerTrade(game, 0, { wood: 1 }, { ore: -1 })).toThrow("Ask for real cards");
    expect(() => offerTrade(game, 0, {}, { ore: 1 })).toThrow("Both sides must give something");
    expect(() => offerTrade(game, 0, { wood: 1 }, { ore: 0 })).toThrow("Both sides must give something");
    expect(() => offerTrade(game, 0, { wood: 1 }, { wood: 1 })).toThrow("Trade different resources");
  });

  test("accepting needs the cards asked for", () => {
    const game = trading();
    game.hands[0] = { ...empty, wood: 1 };

    offerTrade(game, 0, { wood: 1 }, { ore: 2 });
    game.hands[1] = { ...empty, ore: 1 };
    expect(() => answerOffer(game, 1, true)).toThrow("You don't have those cards");
    answerOffer(game, 1, false);
  });

  test("an offer the current player can no longer pay for is not traded", () => {
    const game = trading();
    game.hands = [{ ...empty, wood: 1, marble: 1 }, { ...empty, ore: 1 }, empty];
    game.settlements[corner("Пелагонија", 0)] = 0;

    offerTrade(game, 0, { wood: 1 }, { ore: 1 });
    answerOffer(game, 1, true);
    build(game, 0, "road", hexEdges(hex("Пелагонија"))[0]!);
    expect(() => closeTrade(game, 0, 1)).toThrow("You no longer have those cards");
    expect(game.hands).toEqual([empty, { ...empty, ore: 1 }, empty]);
  });

  test("a partner who can no longer pay is not traded with", () => {
    const game = trading();
    game.hands = [{ ...empty, wood: 1 }, { ...empty, ore: 1 }, empty];

    offerTrade(game, 0, { wood: 1 }, { ore: 1 });
    answerOffer(game, 1, true);
    game.hands[1]!.ore = 0; // e.g. taken by an Откуп
    expect(() => closeTrade(game, 0, 1)).toThrow("That player no longer has those cards");
    expect(game.hands).toEqual([{ ...empty, wood: 1 }, empty, empty]);
  });

  test("ending the turn withdraws the offer", () => {
    const game = trading();
    game.hands = [{ ...empty, wood: 1 }, { ...empty, ore: 1 }, empty];

    offerTrade(game, 0, { wood: 1 }, { ore: 1 });
    endTurn(game, 0);
    expect(game.offer).toBeUndefined();
  });
});
