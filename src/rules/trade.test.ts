import { describe, expect, test } from "bun:test";
import { newGame } from "./setup";
import { answerOffer, closeTrade, offerTrade } from "./trade";

const empty = { wood: 0, wool: 0, wheat: 0, marble: 0, ore: 0 };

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
});
