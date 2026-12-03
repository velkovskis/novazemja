import { describe, expect, test } from "bun:test";
import { edgeCorners, hexCorners, hexEdges, hexes, ports } from "./board";
import { newGame } from "./setup";
import { answerOffer, bankTrade, closeTrade, offerTrade } from "./trade";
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

const port = (name: string) => ports.find((p) => p.name === name)!;

describe("Бит Пазар", () => {
  test("trades 4 of one resource for 1 of any other", () => {
    const game = trading();
    game.hands[0] = { ...empty, wool: 5 };

    bankTrade(game, 0, "wool", "ore");
    expect(game.hands[0]).toEqual({ ...empty, wool: 1, ore: 1 });
    expect(() => bankTrade(game, 0, "wool", "ore")).toThrow("You don't have those cards");
  });

  test("takes a different, real resource, only from the current player after rolling", () => {
    const game = trading();
    game.hands = [{ ...empty, wool: 4 }, { ...empty, wool: 4 }, empty];

    expect(() => bankTrade(game, 0, "wool", "wool")).toThrow("Trade different resources");
    expect(() => bankTrade(game, 0, "gold" as never, "wool")).toThrow("No such resource");
    expect(() => bankTrade(game, 0, "wool", "gold" as never)).toThrow("No such resource");
    expect(() => bankTrade(game, 1, "wool", "ore")).toThrow("Not your turn");
    game.phase = "roll";
    expect(() => bankTrade(game, 0, "wool", "ore")).toThrow("Not the time to trade");
  });

  test("the bank cannot give a resource it has run out of", () => {
    const game = trading();
    game.hands = [{ ...empty, wool: 4 }, { ...empty, ore: 18 }, empty];

    bankTrade(game, 0, "wool", "ore");
    expect(game.hands[0]).toEqual({ ...empty, ore: 1 });
    game.hands[0]!.wool = 4;
    expect(() => bankTrade(game, 0, "wool", "ore")).toThrow("The bank has no more of that");
    expect(game.hands[0]).toEqual({ ...empty, wool: 4, ore: 1 });
  });
});

describe("Премин", () => {
  test("a Село on either corner of a 2:1 Премин trades 2 of its resource for 1 of any other", () => {
    for (const at of edgeCorners(port("Меџитлија").edge)) {
      const game = trading();
      game.hands[0] = { ...empty, wheat: 3 };
      game.settlements[at] = 0;

      bankTrade(game, 0, "wheat", "ore", "Меџитлија");
      expect(game.hands[0]).toEqual({ ...empty, wheat: 1, ore: 1 });
      expect(() => bankTrade(game, 0, "wheat", "ore", "Меџитлија")).toThrow("You don't have those cards");
    }
  });

  test("a 2:1 Премин takes only its own resource", () => {
    const game = trading();
    game.hands[0] = { ...empty, ore: 4 };
    game.settlements[edgeCorners(port("Меџитлија").edge)[0]] = 0;

    expect(() => bankTrade(game, 0, "ore", "wheat", "Меџитлија")).toThrow("This Премин takes only wheat");
  });

  test("every 2:1 Премин trades its own resource", () => {
    expect(ports.map((p) => p.resource).filter((r) => r !== "any").sort()).toEqual(["marble", "ore", "wheat", "wood", "wool"]);
    for (const { name, resource, edge } of ports) {
      if (resource === "any") continue;
      const game = trading();
      game.hands[0]![resource] = 2;
      game.settlements[edgeCorners(edge)[1]] = 0;
      const get = resource === "ore" ? "wood" : "ore";

      bankTrade(game, 0, resource, get, name);
      expect(game.hands[0]).toEqual({ ...empty, [get]: 1 });
    }
  });

  test("a Град on a 3:1 Премин trades 3 of any resource for 1 of another", () => {
    for (const { name, edge } of ports.filter((p) => p.resource === "any")) {
      for (const at of edgeCorners(edge)) {
        const game = trading();
        game.hands[0] = { ...empty, marble: 3, wool: 2 };
        game.cities[at] = 0;

        bankTrade(game, 0, "marble", "wood", name);
        expect(game.hands[0]).toEqual({ ...empty, wool: 2, wood: 1 });
        expect(() => bankTrade(game, 0, "wool", "wood", name)).toThrow("You don't have those cards");
      }
    }
  });

  test("trading on a Премин without your own building there is rejected", () => {
    const game = trading();
    game.hands[0] = { ...empty, wheat: 4 };
    const [a, b] = edgeCorners(port("Меџитлија").edge);

    expect(() => bankTrade(game, 0, "wheat", "ore", "Меџитлија")).toThrow("You have no building on this Премин");
    game.settlements[a] = 1;
    game.cities[b] = 2;
    expect(() => bankTrade(game, 0, "wheat", "ore", "Меџитлија")).toThrow("You have no building on this Премин");
    game.settlements[edgeCorners(port("Табановце").edge)[0]] = 0;
    expect(() => bankTrade(game, 0, "wheat", "ore", "Меџитлија")).toThrow("You have no building on this Премин");
    expect(() => bankTrade(game, 0, "wheat", "ore", "Нигде")).toThrow("No such Премин");
    expect(game.hands[0]).toEqual({ ...empty, wheat: 4 });
  });

  test("the bank cannot give a resource it has run out of", () => {
    const game = trading();
    game.hands = [{ ...empty, wheat: 2 }, { ...empty, ore: 19 }, empty];
    game.settlements[edgeCorners(port("Меџитлија").edge)[0]] = 0;

    expect(() => bankTrade(game, 0, "wheat", "ore", "Меџитлија")).toThrow("The bank has no more of that");
  });
});
