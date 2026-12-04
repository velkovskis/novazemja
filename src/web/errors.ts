import type { Resource } from "../rules/board";
import { terrainWord } from "./words";

/** The rules' refusals (English, from `src/rules`) as players read them. */
const texts: Record<string, string> = {
  "Ask for real cards": "Побарај вистински карти.",
  "Both sides must give something": "Двете страни треба да дадат нешто.",
  "Bought this turn": "Оваа карта ја купи сега; одиграј ја во друг потег.",
  "Build 1 or 2 Пат": "Избери едно или две места за Пат.",
  "Build 2 Пат": "Има место за втор Пат: избери уште едно.",
  "Move the Невреме to another Поле": "Однеси го Невремето на друго поле.",
  "No cards left": "Нема повеќе Развојни карти.",
  "No open offer": "Нема отворена понуда.",
  "No pieces left": "Немаш повеќе од тие фигури.",
  "No such piece": "Таква фигура нема.",
  "No such resource": "Таква суровина нема.",
  "No such Премин": "Таков Премин нема.",
  "Not connected to your Пат": "Мора да се надоврзува на твој Пат.",
  "Not enough cards": "Немаш доволно карти.",
  "Not in this game": "Не си во оваа игра.",
  "Not on the map": "Тоа не е на таблата.",
  "Not the time to build": "Сега не се гради.",
  "Not the time to buy": "Сега не се купува.",
  "Not the time to discard": "Сега не се враќаат карти.",
  "Not the time to end the turn": "Сега не може да се заврши потегот.",
  "Not the time to move the Невреме": "Сега не се носи Невремето.",
  "Not the time to play that card": "Сега не може да се игра таа карта.",
  "Not the time to roll": "Сега не се фрлаат коцките.",
  "Not the time to trade": "Сега не се тргува.",
  "Not your turn": "Не си на ред.",
  "Nothing to discard": "Немаш што да враќаш.",
  "One Развојна карта per turn": "Само една Развојна карта во потег.",
  "Setup is over": "Поставувањето заврши.",
  "Take 2 resources": "Избери точно две суровини.",
  "Take a card from a player on that Поле": "Земи карта од играч на тоа поле.",
  Taken: "Тоа место е зафатено.",
  "That player did not accept": "Тој играч не прифати.",
  "That player no longer has those cards": "Тој играч веќе ги нема тие карти.",
  "The bank has no more of that": "Нема повеќе од таа суровина.",
  "The bank is out of that": "Нема повеќе од таа суровина.",
  "The Пат must touch the Село": "Патот мора да го допира Селото.",
  "Too close to a building": "Премногу близу до друга градба.",
  "Trade different resources": "Менувај различни суровини.",
  "Unknown card": "Непозната карта.",
  "Unknown intent": "Непознат потег.",
  "Upgrade your own Село": "Град се гради само на твое Село.",
  "You don't have that card": "Ја немаш таа карта.",
  "You don't have those cards": "Ги немаш тие карти.",
  "You have no building on this Премин": "Немаш градба на овој Премин.",
  "You made this offer": "Ти ја даде оваа понуда.",
  "You no longer have those cards": "Веќе ги немаш тие карти.",
};

/** A server `error` message for display: rules refusals in Macedonian; room errors are Macedonian already and pass through. */
export function errorText(message: string): string {
  const discard = /^Discard exactly (\d+)$/.exec(message);
  if (discard) return `Врати точно ${discard[1]} ${discard[1] === "1" ? "карта" : "карти"}.`;
  const port = /^This Премин takes only (\w+)$/.exec(message);
  if (port) return `Овој Премин зема само ${terrainWord[port[1] as Resource] ?? port[1]}.`;
  return texts[message] ?? message;
}
