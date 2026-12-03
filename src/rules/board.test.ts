import { describe, expect, test } from "bun:test";
import { dealNumbers, edgeCorners, hexEdges, hexes, ports, type Edge } from "./board";

const hexesOn = (edge: Edge) => hexes.filter((hex) => hexEdges(hex).includes(edge));

describe("hexes", () => {
  test("the map has 21 Полиња: 4 дрво, 4 волна, 4 пченица, 3 мермер, 3 руда, 3 Езеро", () => {
    const counts: Record<string, number> = {};
    for (const hex of hexes) counts[hex.terrain] = (counts[hex.terrain] ?? 0) + 1;

    expect(hexes).toHaveLength(21);
    expect(counts).toEqual({ wood: 4, wool: 4, wheat: 4, marble: 3, ore: 3, lake: 3 });
  });
});

describe("ports", () => {
  test("an edge inside the map is shared by two Полиња", () => {
    // Скопско Поле has a neighbour on all six sides.
    const skopsko = hexes.find((hex) => hex.name === "Скопско Поле")!;
    for (const edge of hexEdges(skopsko)) expect(hexesOn(edge)).toHaveLength(2);
  });

  test("each of the 9 Премини sits on an outer edge", () => {
    expect(ports).toHaveLength(9);
    for (const port of ports) expect(hexesOn(port.edge)).toHaveLength(1);
  });

  test("no two Премини share a corner", () => {
    const portCorners = ports.flatMap((port) => edgeCorners(port.edge));
    expect(new Set(portCorners).size).toBe(18);
  });
});

// mulberry32: a small seeded RNG so deals are reproducible.
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe("dealNumbers", () => {
  test("deals the 18 base-game tokens, one per producing Поле, none on an Езеро", () => {
    const numbers = dealNumbers(seeded(1));

    for (const hex of hexes) {
      if (hex.terrain === "lake") expect(numbers[hex.name]).toBeUndefined();
      else expect(numbers[hex.name]).toBeNumber();
    }
    expect(Object.values(numbers).sort((a, b) => a - b)).toEqual([
      2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12,
    ]);
  });

  test("never puts a 6 or 8 next to another 6 or 8, over many seeded deals", () => {
    const neighbourPairs = hexes.flatMap((a, i) =>
      hexes.slice(i + 1).filter((b) => hexEdges(a).some((edge) => hexEdges(b).includes(edge))).map((b) => [a, b]),
    );
    const red = (n: number | undefined) => n === 6 || n === 8;

    for (let seed = 0; seed < 500; seed++) {
      const numbers = dealNumbers(seeded(seed));
      for (const [a, b] of neighbourPairs) expect(red(numbers[a!.name]) && red(numbers[b!.name])).toBe(false);
    }
  });
});
