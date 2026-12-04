import { expect, test } from "bun:test";
import { listNames, waitingText } from "./roomText";

test("names read as a Macedonian list", () => {
  expect(listNames(["Ана"])).toBe("Ана");
  expect(listNames(["Ана", "Бојан"])).toBe("Ана и Бојан");
  expect(listNames(["Ана", "Бојан", "Цвета", "Дане"])).toBe("Ана, Бојан, Цвета и Дане");
});

test("the Домаќин learns how many more players are needed, then that the game can start", () => {
  expect(waitingText(1, true, "Ана")).toEqual({ title: "Чекаме играчи", hint: "Потребни се уште двајца играчи." });
  expect(waitingText(2, true, "Ана")).toEqual({ title: "Чекаме играчи", hint: "Потребен е уште еден играч." });
  expect(waitingText(3, true, "Ана")).toEqual({ title: "Можете да почнете", hint: "Или почекајте и четврти играч." });
  expect(waitingText(4, true, "Ана")).toEqual({ title: "Сите се тука", hint: "Собата е полна. Почнете кога сте спремни." });
});

test("the others learn who starts the game and when", () => {
  expect(waitingText(2, false, "Ана").hint).toBe("Потребен е уште еден играч, а потоа Ана ја почнува играта.");
  expect(waitingText(3, false, "Ана")).toEqual({ title: "Чекаме да почне играта", hint: "Ана ја почнува играта." });
});
