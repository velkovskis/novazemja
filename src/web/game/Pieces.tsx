import type { Seat } from "../../protocol";
import { hexes, type Corner, type Edge } from "../../rules/board";
import type { Pieces as Placed } from "../../rules/turn";
import { cornerPoint, edgePoints, hexCenter } from "../board/geometry";
import { Storm } from "../board/glyphs";

/** Shapes in board units, centred on a corner. */
const house = "M-23 20 V-4 L0 -25 L23 -4 V20 Z";
const city = "M-35 23 V-5 L-18 -22 L-1 -5 V-14 H35 V23 Z";

export function Road({ edge }: { edge: Edge }) {
  const [a, b] = edgePoints(edge);
  // Stop short of the corners, so buildings stay clear.
  const t = 0.2;
  const line = { x1: a.x + (b.x - a.x) * t, y1: a.y + (b.y - a.y) * t, x2: b.x + (a.x - b.x) * t, y2: b.y + (a.y - b.y) * t };
  return (
    <g className="piece-road">
      <line className="piece-outline" {...line} />
      <line className="piece-fill" {...line} />
    </g>
  );
}

function Building({ corner, shape }: { corner: Corner; shape: string }) {
  const { x, y } = cornerPoint(corner);
  return <path className="piece-building" d={shape} transform={`translate(${x} ${y})`} />;
}

/**
 * Every player's Патишта, Села and Градови, in their colours; `ghost` is a Село about to be placed.
 * The Невреме is drawn again on top, where the Board puts it, so pieces on its Поле never hide it.
 */
export function Pieces({ game, players, ghost }: { game: Placed & { storm: string }; players: readonly Seat[]; ghost?: { corner: Corner; colour: Seat["colour"] } }) {
  const colour = (owner: number) => players[owner]?.colour;
  const storm = hexCenter(hexes.find((hex) => hex.name === game.storm)!);
  return (
    <g className="pieces">
      {Object.entries(game.roads).map(([edge, owner]) => (
        <g key={edge} data-colour={colour(owner)}>
          <Road edge={edge} />
        </g>
      ))}
      {Object.entries(game.settlements).map(([corner, owner]) => (
        <g key={corner} data-colour={colour(owner)} data-settlement={corner}>
          <Building corner={corner} shape={house} />
        </g>
      ))}
      {Object.entries(game.cities).map(([corner, owner]) => (
        <g key={corner} data-colour={colour(owner)} data-city={corner}>
          <Building corner={corner} shape={city} />
        </g>
      ))}
      {ghost && (
        <g className="piece-ghost" data-colour={ghost.colour}>
          <Building corner={ghost.corner} shape={house} />
        </g>
      )}
      <Storm x={storm.x} y={storm.y - 68} />
    </g>
  );
}
