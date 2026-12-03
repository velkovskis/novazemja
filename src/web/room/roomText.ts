/** „Ана“, „Ана и Бојан“, „Ана, Бојан и Цвета“. */
export function listNames(names: string[]) {
  if (names.length < 2) return names.join("");
  return `${names.slice(0, -1).join(", ")} и ${names.at(-1)}`;
}

const stillNeeded = ["", "Потребен е уште еден играч", "Потребни се уште двајца играчи"];

/** The waiting screen's title and hint for `count` seated players. */
export function waitingText(count: number, isHost: boolean, hostName: string): { title: string; hint: string } {
  const needed = stillNeeded[Math.max(0, 3 - count)]!;
  if (isHost) {
    if (needed) return { title: "Чекаме играчи", hint: `${needed}.` };
    if (count < 4) return { title: "Можете да почнете", hint: "Или почекајте и четврти играч." };
    return { title: "Сите се тука", hint: "Собата е полна. Почнете кога сте спремни." };
  }
  if (needed) return { title: "Чекаме играчи", hint: `${needed}, а потоа ${hostName} ја почнува играта.` };
  return { title: "Чекаме да почне играта", hint: `${hostName} ја почнува играта.` };
}
