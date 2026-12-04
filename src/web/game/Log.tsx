import type { LogEntry, Seat } from "../../protocol";
import { logLines } from "./logText";

/** How many recent moves the log shows. */
const shown = 40;

/** What happened, newest first; production lines („Пелагонија: Ана +1 пченица“) under the move that caused them. */
export function Log({ log, players }: { log: readonly LogEntry[]; players: readonly Seat[] }) {
  const names = players.map((p) => p.nickname);
  const recent = log.slice(-shown).reverse();
  return (
    <section className="game-panel log" aria-labelledby="log-title">
      <h2 id="log-title">Што се случи</h2>
      {recent.length === 0 ? (
        <p className="panel-note">Уште ништо. Првиот играч поставува Село и Пат.</p>
      ) : (
        <ol className="log-entries">
          {recent.map((entry, i) => {
            const [move, ...paid] = logLines(entry, names);
            return (
              <li key={log.length - i} className="log-entry" data-colour={players[entry.player]?.colour}>
                <span className="log-move">{move}</span>
                {paid.map((line) => {
                  const [place, rest] = line.split(": ");
                  return (
                    <span key={line} className="log-paid">
                      {rest === undefined ? line : <><strong>{place}</strong>: {rest}</>}
                    </span>
                  );
                })}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
