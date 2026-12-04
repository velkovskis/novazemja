import type { KeyboardEvent, ReactNode } from "react";
import { hexCorners, hexEdges, hexes, ports, type Corner, type Edge, type Hex } from "../../rules/board";
import { portRate, terrainWord } from "../words";
import { cornerPoint, edgePoints, hexCenter, type Point } from "./geometry";
import { Storm, TerrainGlyph } from "./glyphs";

/** Places on the board a player may tap, and what happens when they do. */
export type Tappable<T> = { at: readonly T[]; onTap: (at: T) => void };

export type BoardProps = {
  /** Each producing Поле's number token, by name (Game["numbers"]). */
  numbers: Readonly<Record<string, number>>;
  /** The Поле the Невреме is on (Game["storm"]). */
  storm: string;
  /** The Поле shown as selected, by name. */
  selected?: string;
  onHexTap?: (name: string) => void;
  corners?: Tappable<Corner>;
  edges?: Tappable<Edge>;
  /** Drawn above the Полиња and below the tap targets, in board units (see geometry.ts). */
  children?: ReactNode;
};

const GAP = 0.95; // Полиња are drawn shrunk toward their centre, so the ground shows between them.
const NAME = { size: 35, longSize: 32, maxWidth: 158 };
const TOKEN = { y: 58, r: 31 };
const PLATE = { name: 29, rate: 27, padX: 12, height: 68 };

/** A rough width of a line of Fira Sans Condensed, in board units; generous so it errs toward fitting. */
const textWidth = (text: string, size: number) => text.length * size * 0.52;

/**
 * Where each Премин's signpost plate stands, in the rules' corner grid (x across, y down).
 * Placed by hand into the empty ground around the map, so the board stays narrow enough for a phone.
 */
const signAt: Record<string, [number, number]> = {
  Блато: [-0.1, 0.35],
  Блаце: [2.4, -3.3],
  Табановце: [4.6, -3.3],
  "Деве Баир": [9, -3.2],
  Делчево: [9.85, 0.1],
  "Ново Село": [9.95, 6],
  Богородица: [8.1, 12.2],
  Меџитлија: [4.4, 12.2],
  Ќафасан: [-0.2, 11.7],
};

const portSigns = ports.map((port) => {
  const [a, b] = edgePoints(port.edge);
  const rate = portRate(port);
  const width = Math.max(textWidth(port.name, PLATE.name), textWidth(rate, PLATE.rate)) + 2 * PLATE.padX;
  const [x, y] = signAt[port.name]!;
  return { port, rate, a, b, width, plate: cornerPoint(`${x},${y}`) };
});

const viewBox = (() => {
  const points: Point[] = hexes.flatMap((hex) => hexCorners(hex).map(cornerPoint));
  for (const { plate, width } of portSigns) {
    points.push({ x: plate.x - width / 2, y: plate.y - PLATE.height / 2 }, { x: plate.x + width / 2, y: plate.y + PLATE.height / 2 });
  }
  const pad = 6;
  const minX = Math.min(...points.map((p) => p.x)) - pad;
  const minY = Math.min(...points.map((p) => p.y)) - pad;
  const maxX = Math.max(...points.map((p) => p.x)) + pad;
  const maxY = Math.max(...points.map((p) => p.y)) + pad;
  return `${minX} ${minY} ${maxX - minX} ${maxY - minY}`;
})();

function shape(hex: Hex, scale = GAP) {
  const c = hexCenter(hex);
  return hexCorners(hex)
    .map(cornerPoint)
    .map((p) => `${c.x + (p.x - c.x) * scale},${c.y + (p.y - c.y) * scale}`)
    .join(" ");
}

/** Pressing Enter or Space on a focused target taps it, as a button would. */
const onKeys = (tap: () => void) => (event: KeyboardEvent) => {
  if (event.key !== "Enter" && event.key !== " ") return;
  event.preventDefault();
  tap();
};

function Field({ hex, number, storm, selected, onTap }: { hex: Hex; number?: number; storm: boolean; selected: boolean; onTap?: () => void }) {
  const { x, y } = hexCenter(hex);
  const lines = hex.name.split(" ");
  const label = [hex.name, hex.terrain === "lake" ? undefined : terrainWord[hex.terrain], number, storm ? "Невреме" : undefined]
    .filter((part) => part !== undefined)
    .join(", ");
  // Baseline of the first line. Every Езеро name has two lines and no token below it.
  const firstY = y + (hex.terrain === "lake" ? -4 : lines.length > 1 ? -24 : 6);
  return (
    <g
      className="field"
      data-hex={hex.name}
      data-terrain={hex.terrain}
      aria-label={label}
      {...(onTap && { role: "button", tabIndex: 0, "aria-pressed": selected, onClick: onTap, onKeyDown: onKeys(onTap) })}
    >
      <polygon className="field-shape" points={shape(hex)} />
      {storm ? <Storm x={x} y={y - 68} /> : <TerrainGlyph terrain={hex.terrain} x={x} y={y - 74} scale={0.8} />}
      <g className="field-name" aria-hidden>
        {lines.map((line, i) => {
          const size = line.length >= 10 ? NAME.longSize : NAME.size;
          const squeeze = textWidth(line, size) > NAME.maxWidth;
          return (
            <text
              key={line}
              x={x}
              y={firstY + i * 34}
              fontSize={size}
              {...(squeeze && { textLength: NAME.maxWidth, lengthAdjust: "spacingAndGlyphs" })}
            >
              {line}
            </text>
          );
        })}
      </g>
      {number !== undefined && (
        <g className={number === 6 || number === 8 ? "token token-hot" : "token"} data-token aria-hidden>
          <circle cx={x} cy={y + TOKEN.y} r={TOKEN.r} />
          <text x={x} y={y + TOKEN.y} dy="0.36em">
            {number}
          </text>
        </g>
      )}
    </g>
  );
}

/** The map of Нова земја: the Полиња with their names and numbers, the Премини and the Невреме. */
export function Board({ numbers, storm, selected, onHexTap, corners, edges, children }: BoardProps) {
  const selectedHex = hexes.find((hex) => hex.name === selected);
  return (
    <svg className="board" viewBox={viewBox} role="group" aria-label="Табла">
      {hexes.map((hex) => (
        <Field
          key={hex.name}
          hex={hex}
          number={numbers[hex.name]}
          storm={storm === hex.name}
          selected={selected === hex.name}
          onTap={onHexTap && (() => onHexTap(hex.name))}
        />
      ))}
      {selectedHex && <polygon className="field-selected" points={shape(selectedHex, 1)} />}
      <g data-ports>
        {portSigns.map(({ port, rate, a, b, width, plate }) => (
          <g key={port.name} className="port" aria-label={`Премин ${port.name}, ${rate}`}>
            <line className="port-post" x1={(a.x + b.x) / 2} y1={(a.y + b.y) / 2} x2={plate.x} y2={plate.y} />
            <line className="port-barrier" x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
            <line className="port-barrier-stripes" x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
            <rect className="port-plate" x={plate.x - width / 2} y={plate.y - PLATE.height / 2} width={width} height={PLATE.height} rx={8} />
            <text className="port-name" x={plate.x} y={plate.y - 4} fontSize={PLATE.name} aria-hidden>
              {port.name}
            </text>
            <text className="port-rate" x={plate.x} y={plate.y + 24} fontSize={PLATE.rate} aria-hidden>
              {rate}
            </text>
          </g>
        ))}
      </g>
      {children}
      {/* Wide, invisible hit areas under the marks: on a 360 px phone a board unit is about a third of a pixel. */}
      {edges?.at.map((edge) => {
        const [a, b] = edgePoints(edge);
        return <line key={edge} className="edge-hit" x1={a.x} y1={a.y} x2={b.x} y2={b.y} aria-hidden onClick={() => edges.onTap(edge)} />;
      })}
      {edges?.at.map((edge) => {
        const [a, b] = edgePoints(edge);
        const tap = () => edges.onTap(edge);
        return (
          <line key={edge} className="edge-target" data-edge={edge} x1={a.x} y1={a.y} x2={b.x} y2={b.y} role="button" tabIndex={0} onClick={tap} onKeyDown={onKeys(tap)} />
        );
      })}
      {corners?.at.map((corner) => {
        const { x, y } = cornerPoint(corner);
        return <circle key={corner} className="corner-hit" cx={x} cy={y} r={45} aria-hidden onClick={() => corners.onTap(corner)} />;
      })}
      {corners?.at.map((corner) => {
        const { x, y } = cornerPoint(corner);
        const tap = () => corners.onTap(corner);
        return (
          <circle key={corner} className="corner-target" data-corner={corner} cx={x} cy={y} r={22} role="button" tabIndex={0} onClick={tap} onKeyDown={onKeys(tap)} />
        );
      })}
    </svg>
  );
}
