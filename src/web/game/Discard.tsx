import { useState } from "react";
import type { Hand } from "../../rules/setup";
import { terrainWord } from "../words";
import { ResourceMark } from "./Cards";
import { resources } from "../../rules/board";
import { cardCount } from "./logText";

/** After a 7: pick exactly `owed` cards from `hand` to give back. */
export function Discard({ hand, owed, onDiscard }: { hand: Hand; owed: number; onDiscard: (cards: Partial<Hand>) => void }) {
  const [give, setGive] = useState<Partial<Hand>>({});
  const picked = resources.reduce((n, resource) => n + (give[resource] ?? 0), 0);
  const change = (resource: keyof Hand, by: number) => setGive({ ...give, [resource]: (give[resource] ?? 0) + by });
  return (
    <div className="discard">
      <p className="action-hint">
        Имаш повеќе од 7 карти. Избери {cardCount(owed)} што ги враќаш.
      </p>
      <ul className="discard-rows">
        {resources.map((resource) => {
          const n = give[resource] ?? 0;
          return (
            <li key={resource} className="discard-row" data-terrain={resource}>
              <ResourceMark resource={resource} />
              <span className="discard-word">
                {terrainWord[resource]} <span className="discard-have">имаш {hand[resource]}</span>
              </span>
              <button type="button" className="step" aria-label={`Помалку ${terrainWord[resource]}`} disabled={n === 0} onClick={() => change(resource, -1)}>
                −
              </button>
              <output className="discard-n" aria-label={`Враќаш ${n} ${terrainWord[resource]}`}>
                {n}
              </output>
              <button
                type="button"
                className="step"
                aria-label={`Повеќе ${terrainWord[resource]}`}
                disabled={n >= hand[resource] || picked >= owed}
                onClick={() => change(resource, 1)}
              >
                +
              </button>
            </li>
          );
        })}
      </ul>
      <button type="button" className="button button-primary button-wide" disabled={picked !== owed} onClick={() => onDiscard(give)}>
        Врати {picked} од {owed}
      </button>
    </div>
  );
}
