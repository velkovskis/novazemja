import type { Intent, LogEntry } from "../../protocol";
import { edgeCorners, hexCorners, hexes, ports, type Resource } from "../../rules/board";
import type { Hand } from "../../rules/setup";
import type { Production } from "../../rules/turn";
import { terrainWord } from "../words";
import { awardLines } from "./cards/awardText";

export const resources: readonly Resource[] = ["wood", "marble", "wool", "wheat", "ore"];

/** „1 карта“, „3 карти“. */
export const cardCount = (n: number) => `${n} ${n === 1 ? "карта" : "карти"}`;

/** „2 дрво, 1 волна“, in the usual resource order, leaving out zeros. */
export const cardsText = (cards: Partial<Hand>) =>
  resources
    .filter((resource) => (cards[resource] ?? 0) > 0)
    .map((resource) => `${cards[resource]} ${terrainWord[resource]}`)
    .join(", ");

/** „А“, „А и Б“, „А, Б и В“. */
export const listText = (words: readonly string[]) =>
  words.length < 2 ? (words[0] ?? "") : `${words.slice(0, -1).join(", ")} и ${words.at(-1)}`;

/** The Полиња a corner or edge belongs to, by name, for „кај …“. */
function near(at: string): string {
  const ends = at.includes("|") ? edgeCorners(at) : [at];
  return listText(hexes.filter((hex) => ends.every((corner) => hexCorners(hex).includes(corner))).map((hex) => hex.name));
}

const pieceWord = { road: "Пат", settlement: "Село", city: "Град" } as const;
export const cardWord = { knight: "Сонце", roadBuilding: "Патна екипа", yearOfPlenty: "Берба", monopoly: "Откуп" } as const;

/** „Пелагонија: Ана +1 пченица“, one line per Поле and player, a Град's two added to a Село's one. */
function productionLines(production: Production[], names: readonly string[]): string[] {
  const paid = new Map<string, Production>();
  for (const p of production) {
    const key = `${p.hex}|${p.player}`;
    const seen = paid.get(key);
    paid.set(key, seen ? { ...seen, amount: seen.amount + p.amount } : p);
  }
  return [...paid.values()].map(({ hex, player, resource, amount }) => `${hex}: ${names[player]} +${amount} ${terrainWord[resource]}`);
}

function intentText(intent: Intent, name: string, names: readonly string[], trade: LogEntry["trade"]): string {
  switch (intent.type) {
    case "placeSetup":
      return `${name} постави Село и Пат кај ${near(intent.settlement)}`;
    case "roll":
      return `${name} фрли коцки`;
    case "discard": {
      const n = Object.values(intent.cards).reduce((sum, k) => sum + (k ?? 0), 0);
      return `${name} врати ${cardCount(n)}: ${cardsText(intent.cards)}`;
    }
    case "moveStorm":
      return `${name} го однесе Невремето на ${intent.hex}${intent.from === undefined ? "" : ` и зеде карта од ${names[intent.from]}`}`;
    case "build":
      return `${name} изгради ${pieceWord[intent.piece]} кај ${near(intent.at)}`;
    case "endTurn":
      return `${name} го заврши потегот`;
    case "offerTrade":
      return `${name} нуди ${cardsText(intent.give)} за ${cardsText(intent.get)}`;
    case "answerOffer":
      return `${name} ја ${intent.accept ? "прифати" : "одби"} понудата`;
    case "closeTrade":
      return trade
        ? `${name} даде ${cardsText(trade.give)} на ${names[intent.partner]} за ${cardsText(trade.get)}`
        : `${name} се замени со ${names[intent.partner]}`;
    case "bankTrade": {
      const port = ports.find((p) => p.name === intent.port);
      const rate = !port ? 4 : port.resource === "any" ? 3 : 2;
      return `${name} даде ${rate} ${terrainWord[intent.give]} за 1 ${terrainWord[intent.get]} на ${port ? `Премин ${port.name}` : "Бит Пазар"}`;
    }
    case "buyDevCard":
      return `${name} купи Развојна карта`;
    case "playDevCard": {
      const played = `${name} одигра ${cardWord[intent.card]}`;
      if (intent.card === "yearOfPlenty") return `${played} и зеде ${listText(intent.resources.map((r) => terrainWord[r]))}`;
      if (intent.card === "monopoly") return `${played} за ${terrainWord[intent.resource]}`;
      return played;
    }
  }
}

/** What one log entry says, as lines of text: the move first, then what any Поле paid and any award that changed hands. */
export function logLines({ player, intent, dice, production = [], trade, awards = [] }: LogEntry, names: readonly string[]): string[] {
  const name = names[player]!;
  if (dice) {
    const total = dice[0] + dice[1];
    const roll = `${name} фрли ${total} (${dice[0]} + ${dice[1]})`;
    if (total === 7) return [`${roll}: Невреме!`];
    return [roll, ...(production.length ? productionLines(production, names) : ["Ниедно поле не роди."])];
  }
  return [intentText(intent, name, names, trade), ...productionLines(production, names), ...awardLines(awards, names)];
}
