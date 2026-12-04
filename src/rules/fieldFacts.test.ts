import { expect, test } from "bun:test";
import { hexes } from "./board";
import { fieldFacts, victoryPointFacts } from "./fieldFacts";

test("every Поле has its own fact sentence", () => {
  for (const hex of hexes) expect(fieldFacts[hex.name]?.text).toEndWith(".");
  expect(Object.keys(fieldFacts).sort()).toEqual(hexes.map((hex) => hex.name).sort());
});

test("a fact names its source when it has one", () => {
  expect(fieldFacts["Пелагонија"]).toEqual({ text: "Пелагонија дава третина од целата пченица во државата." });
  expect(fieldFacts["Охридско Езеро"]).toEqual({
    text: "Охридското Езеро е едно од најстарите езера во Европа и е под заштита на УНЕСКО.",
    source: "https://whc.unesco.org/en/list/99",
  });
});

test("each of the 5 Знаменитости has a fact", () => {
  expect(Object.keys(victoryPointFacts)).toEqual(["Самуилова тврдина", "Стоби", "Кокино", "Маркови Кули", "Камен мост"]);
});
