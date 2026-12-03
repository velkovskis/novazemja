import { hexes } from "../rules/board";
import { fieldFacts } from "../rules/fieldFacts";
import { TerrainGlyph } from "./board/glyphs";
import { terrainWord } from "./words";

/** The sentence about the tapped Поле, or an invitation to tap one. */
export function FactPlate({ hexName, number }: { hexName?: string; number?: number }) {
  const hex = hexes.find((h) => h.name === hexName);
  if (!hex) {
    return (
      <section className="fact fact-empty" aria-live="polite">
        <h2>Допри поле</h2>
        <p>Секое поле е вистинско место во Македонија. Допри го за да дознаеш нешто за него.</p>
      </section>
    );
  }
  const fact = fieldFacts[hex.name]!;
  return (
    <section className="fact" aria-live="polite" data-terrain={hex.terrain}>
      <h2>{hex.name}</h2>
      <p className="fact-meta">
        <svg className="fact-glyph" viewBox="-22 -22 44 44" aria-hidden>
          <TerrainGlyph terrain={hex.terrain} x={0} y={0} />
        </svg>
        <span>{hex.terrain === "lake" ? "Езеро, не дава ништо" : terrainWord[hex.terrain]}</span>
        {number !== undefined && <span className="fact-number">број {number}</span>}
      </p>
      <p className="fact-text">{fact.text}</p>
      {fact.source && (
        <a className="fact-source" href={fact.source} target="_blank" rel="noreferrer">
          Извор
        </a>
      )}
    </section>
  );
}
