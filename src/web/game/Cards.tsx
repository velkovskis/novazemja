import { resources, type Resource } from "../../rules/board";
import type { Hand as Cards } from "../../rules/setup";
import { TerrainGlyph } from "../board/glyphs";
import { terrainWord } from "../words";
import { cardCount } from "./logText";

/** A resource's glyph in its terrain colour: told apart by shape as well as colour. */
export function ResourceMark({ resource }: { resource: Resource }) {
  return (
    <svg className="resource-mark" data-terrain={resource} viewBox="-22 -22 44 44" aria-hidden>
      <TerrainGlyph terrain={resource} x={0} y={0} />
    </svg>
  );
}

/** Small inline cards, e.g. a cost: „[дрво] 1 [мермер] 1“. */
export function CardList({ cards }: { cards: Partial<Cards> }) {
  return (
    <span className="card-list">
      {resources
        .filter((resource) => (cards[resource] ?? 0) > 0)
        .map((resource) => (
          <span key={resource} className="card-list-item" aria-label={`${cards[resource]} ${terrainWord[resource]}`}>
            <ResourceMark resource={resource} />
            {cards[resource]! > 1 && <span aria-hidden>×{cards[resource]}</span>}
          </span>
        ))}
    </span>
  );
}

/** The player's own cards, one tile per resource, empty ones faded. */
export function Hand({ hand }: { hand: Cards }) {
  const total = resources.reduce((n, resource) => n + hand[resource], 0);
  return (
    <section className="game-panel hand" aria-labelledby="hand-title">
      <h2 id="hand-title">
        Твои карти <span className="panel-count">{cardCount(total)}</span>
      </h2>
      <ul className="hand-tiles">
        {resources.map((resource) => (
          <li key={resource} className="hand-tile" data-terrain={resource} data-empty={hand[resource] === 0 || undefined}>
            <ResourceMark resource={resource} />
            <span className="hand-count">{hand[resource]}</span>
            <span className="hand-word">{terrainWord[resource]}</span>
          </li>
        ))}
      </ul>
      {total > 7 && <p className="panel-note">Имаш повеќе од 7 карти: ако падне 7, враќаш половина.</p>}
    </section>
  );
}
