import { edgeCorners, type Corner, type Edge, type Hex } from "../../rules/board";

/** Board units: a Поле is 2 × HEX_SIZE tall, corner to corner. */
export const HEX_SIZE = 100;
const unitX = (Math.sqrt(3) / 2) * HEX_SIZE;
const unitY = HEX_SIZE / 2;

export type Point = { x: number; y: number };

/** Where a corner of the rules' "x,y" grid sits on the board, in board units. */
export function cornerPoint(corner: Corner): Point {
  const [x, y] = corner.split(",").map(Number) as [number, number];
  return { x: x * unitX, y: y * unitY };
}

export const edgePoints = (edge: Edge) => edgeCorners(edge).map(cornerPoint) as [Point, Point];

export const hexCenter = (hex: Hex): Point => ({ x: (2 * hex.q + hex.r) * unitX, y: 3 * hex.r * unitY });
