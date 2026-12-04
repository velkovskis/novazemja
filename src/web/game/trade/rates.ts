import { edgeCorners, ports, resources, tradeRate, type Port, type Resource } from "../../../rules/board";
import type { Pieces } from "../../../rules/turn";

/** How many of one resource the bank takes for one card, and at which Премин (none: the Бит Пазар). */
export type Rate = { rate: number; port?: string };

/** The Премини where `player` has a Село or Град, in map order. */
export const ownPorts = (game: Pieces, player: number): Port[] =>
  ports.filter((port) => edgeCorners(port.edge).some((corner) => (game.settlements[corner] ?? game.cities[corner]) === player));

/** The best rate `player` has for giving each resource: 2:1 at a Премин for it, 3:1 at a Премин for any, else 4:1. */
export function bankRates(game: Pieces, player: number): Record<Resource, Rate> {
  const own = ownPorts(game, player);
  return Object.fromEntries(
    resources.map((resource) => {
      // A Премин for this resource beats one for any, which beats the Бит Пазар.
      const port = own.find((p) => p.resource === resource) ?? own.find((p) => p.resource === "any");
      const rate: Rate = port ? { rate: tradeRate(port), port: port.name } : { rate: tradeRate() };
      return [resource, rate];
    }),
  ) as Record<Resource, Rate>;
}
