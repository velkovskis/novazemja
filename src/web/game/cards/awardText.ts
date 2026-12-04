import type { AwardChange } from "../../../protocol";

/** Each award's name and its pronoun („го“ for Најдолг пат, „ја“ for Сончева страна). */
export const awardWord = {
  longestRoad: { name: "Најдолг пат", it: "го" },
  largestArmy: { name: "Сончева страна", it: "ја" },
} as const satisfies Record<AwardChange["award"], { name: string; it: string }>;

/** „Сончева страна: Ана ја зеде од Бојан“: one log line per award that changed hands. */
export const awardLines = (awards: readonly AwardChange[], names: readonly string[]) =>
  awards.map(({ award, from, to }) => {
    const { name, it } = awardWord[award];
    if (to === null) return `${name}: ${names[from!]} ${it} изгуби, сега никој не ${it} држи`;
    if (from === null) return `${name}: ${names[to]} ${it} доби, +2 поени`;
    return `${name}: ${names[to]} ${it} зеде од ${names[from]}`;
  });
