import { edgeCorners, ports, type Port, type Resource } from "../../../rules/board";
import type { Hand } from "../../../rules/setup";
import type { Pieces } from "../../../rules/turn";
import { resources } from "../logText";

/** How many of one resource the bank takes for one card, and at which Премин (none: the Бит Пазар). */
export type Rate = { rate: number; port?: string };

/** The Премини where `player` has a Село or Град, in map order. */
export const ownPorts = (game: Pieces, player: number): Port[] =>
  ports.filter((port) => edgeCorners(port.edge).some((corner) => (game.settlements[corner] ?? game.cities[corner]) === player));

/** The best rate `player` has for giving each resource: 2:1 at a Премин for it, 3:1 at a Премин for any, else 4:1. */
export function bankRates(game: Pieces, player: number): Record<Resource, Rate> {
  const own = ownPorts(game, player);
  const three = own.find((port) => port.resource === "any");
  return Object.fromEntries(
    resources.map((resource) => {
      const two = own.find((port) => port.resource === resource);
      const rate: Rate = two ? { rate: 2, port: two.name } : three ? { rate: 3, port: three.name } : { rate: 4 };
      return [resource, rate];
    }),
  ) as Record<Resource, Rate>;
}

/** The cards `hand` lacks to give `cards`; empty when it has them all. */
export function missing(hand: Hand, cards: Partial<Hand>): Partial<Hand> {
  const short: Partial<Hand> = {};
  for (const resource of resources) {
    const n = cards[resource] ?? 0;
    if (hand[resource] < n) short[resource] = n - hand[resource];
  }
  return short;
}
