import type { Colour } from "../protocol";
import type { Port, Terrain } from "../rules/board";

/** What players read for each terrain. */
export const terrainWord: Record<Terrain, string> = {
  wood: "дрво",
  wool: "волна",
  wheat: "пченица",
  marble: "мермер",
  ore: "руда",
  lake: "езеро",
};

export const portRate = (port: Port) => (port.resource === "any" ? "3:1" : `2:1 ${terrainWord[port.resource]}`);

/** What players read for each player colour. */
export const colourWord: Record<Colour, string> = { blue: "сина", orange: "портокалова", purple: "виолетова", black: "црна" };
