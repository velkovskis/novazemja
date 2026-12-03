import { useState, type ReactNode } from "react";
import type { GameView, Intent, Seat } from "../../../protocol";
import { resources, type Edge, type Resource } from "../../../rules/board";
import { victoryPointFacts } from "../../../rules/fieldFacts";
import { isVictoryPointCard, type DevCard, type Hand } from "../../../rules/setup";
import { terrainWord } from "../../words";
import { CardList, ResourceMark } from "../Cards";
import { costs } from "../../../rules/turn";
import { cardCount, cardsText, cardWord } from "../logText";
import { Road } from "../Pieces";
import { CardMark } from "./marks";
import { buyBlock, devCardHand, roadBuildingSpots, type CardRow, type PlayCard } from "./playable";
import "./cards.css";

/** What each card does, as a child reads it next to the card. */
const cardText: Record<PlayCard, string> = {
  knight: "Однеси го Невремето на друго поле и земи една карта од играч таму.",
  roadBuilding: "Изгради два Пата бесплатно.",
  yearOfPlenty: "Земи две карти по избор.",
  monopoly: "Сите други ти ги даваат картите од една суровина што ќе ја избереш.",
};

export type DevCardsProps = {
  game: GameView;
  seat: number;
  hand: Hand;
  /** The card being played, and for a Патна екипа the Пат already picked on the board. */
  picked?: PlayCard;
  roads?: readonly Edge[];
  pick(next: { card?: PlayCard; roads?: Edge[] }): void;
  sendIntent(intent: Intent): void;
};

/** The player's Развојни карти: each kind with what it does and how to play it now, their Знаменитости, and buying one. */
export function DevCards({ game, seat, hand, picked, roads = [], pick, sendIntent }: DevCardsProps) {
  const { cards, victoryPoints, note } = devCardHand(game, seat);
  const total = (game.devCards[seat] as DevCard[]).length;
  const mine = game.current === seat;
  return (
    <section className="game-panel dev-cards" aria-labelledby="dev-title">
      <h2 id="dev-title">
        Развојни карти <span className="panel-count">{cardCount(total)}</span>
      </h2>
      {total === 0 ? (
        <p className="action-hint">
          Уште немаш. Секоја чини <CardList cards={costs.devCard} /> и се купува откако ќе фрлиш.
        </p>
      ) : (
        <ul className="dev-list">
          {cards.map((row) => (
            <CardItem
              key={row.card}
              row={row}
              mine={mine}
              open={picked === row.card}
              onOpen={() => pick(picked === row.card ? {} : { card: row.card, ...(row.card === "roadBuilding" && { roads: [] }) })}
            >
              <PlayCardForm card={row.card} game={game} seat={seat} roads={roads} pick={pick} sendIntent={sendIntent} />
            </CardItem>
          ))}
          {victoryPoints.map((landmark, i) => (
            <li key={`${landmark}${i}`} className="dev-card dev-landmark">
              <CardMark kind="victoryPoint" />
              <div className="dev-body">
                <h3 className="dev-name">{landmark}</h3>
                <p className="dev-text">Знаменитост: +1 поен. Другите ќе ја видат на крајот.</p>
                <p className="dev-fact">{victoryPointFacts[landmark].text}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
      {note && cards.length > 0 && <p className="panel-note">{note}</p>}
      {mine && game.phase === "build" && <Buy game={game} hand={hand} onBuy={() => sendIntent({ type: "buyDevCard" })} />}
    </section>
  );
}

type CardItemProps = { row: CardRow; mine: boolean; open: boolean; onOpen(): void; children: ReactNode };

/** One kind of card: its mark, name and count, what it does, and on your turn a button to play it (or why not yet). */
function CardItem({ row, mine, open, onOpen, children }: CardItemProps) {
  const { card, count, fresh } = row;
  return (
    <li className="dev-card" data-fresh={fresh === count || undefined} data-open={open || undefined}>
      <CardMark kind={card} />
      <div className="dev-body">
        <h3 className="dev-name">
          {cardWord[card]}
          {count > 1 && <span className="dev-count"> ×{count}</span>}
          {fresh > 0 && <span className="dev-fresh">{fresh === count ? (count > 1 ? "нови" : "нова") : `${fresh} нова`}</span>}
        </h3>
        <p className="dev-text">{cardText[card]}</p>
        {row.why && <p className="dev-why">{row.why}</p>}
      </div>
      {mine && row.playable && (
        <button type="button" className={`button dev-play${open ? " button-quiet" : ""}`} aria-expanded={open} onClick={onOpen}>
          {open ? "Откажи" : "Одиграј"}
        </button>
      )}
      {open && <div className="dev-form">{children}</div>}
    </li>
  );
}

type FormProps = Pick<DevCardsProps, "game" | "seat" | "pick" | "sendIntent"> & { card: PlayCard; roads: readonly Edge[] };

/** How the opened card is played: a last word and the button that plays it, after picking what it needs. */
function PlayCardForm({ card, game, seat, roads, pick, sendIntent }: FormProps) {
  switch (card) {
    case "knight":
      return (
        <>
          <p className="action-hint">Потоа допри поле за Невремето. Никој не враќа карти.</p>
          <button type="button" className="button button-wide" onClick={() => sendIntent({ type: "playDevCard", card: "knight" })}>
            Одиграј Сонце
          </button>
        </>
      );
    case "roadBuilding": {
      if (!roads.length) return <p className="action-hint">Допри една од сивите линии на таблата за првиот Пат.</p>;
      const more = roadBuildingSpots(game, seat, roads).length > 0;
      return (
        <>
          <p className="action-hint">{more ? "Допри уште една линија за вториот Пат." : "Нема место за втор Пат."}</p>
          <div className="action-row">
            {!more && (
              <button type="button" className="button" onClick={() => sendIntent({ type: "playDevCard", card: "roadBuilding", roads: [...roads] })}>
                Изгради само еден Пат
              </button>
            )}
            <button type="button" className="button button-quiet" onClick={() => pick({ card: "roadBuilding", roads: [] })}>
              Почни одново
            </button>
          </div>
        </>
      );
    }
    case "yearOfPlenty":
      return <YearOfPlenty onTake={(resources) => sendIntent({ type: "playDevCard", card: "yearOfPlenty", resources })} />;
    case "monopoly":
      return <Monopoly onTake={(resource) => sendIntent({ type: "playDevCard", card: "monopoly", resource })} />;
  }
}

/** Берба: tap a resource for one more (the same one twice if you like), „−“ under it for one less, up to two. Same tiles as trading. */
function YearOfPlenty({ onTake }: { onTake(resources: [Resource, Resource]): void }) {
  const [picks, setPicks] = useState<Resource[]>([]);
  const counts: Partial<Hand> = {};
  for (const r of picks) counts[r] = (counts[r] ?? 0) + 1;
  return (
    <>
      <p className="action-hint">Избери две карти, може и две исти.</p>
      <ul className="trade-tiles">
        {resources.map((resource) => {
          const n = counts[resource] ?? 0;
          const word = terrainWord[resource];
          return (
            <li key={resource} className="trade-count" data-terrain={resource} data-picked={n > 0 || undefined}>
              <button
                type="button"
                className="trade-tile"
                aria-label={`Земаш ${n} ${word}: додај една`}
                disabled={picks.length === 2}
                onClick={() => setPicks([...picks, resource])}
              >
                <ResourceMark resource={resource} />
                <span className="trade-n">{n}</span>
                <span className="trade-word">{word}</span>
              </button>
              <button
                type="button"
                className="trade-less"
                aria-label={`Една ${word} помалку`}
                disabled={n === 0}
                onClick={() => setPicks(picks.filter((_, i) => i !== picks.lastIndexOf(resource)))}
              >
                −
              </button>
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        className="button button-wide"
        disabled={picks.length < 2}
        onClick={() => onTake(picks as [Resource, Resource])}
      >
        {picks.length < 2 ? `Избери уште ${2 - picks.length}` : `Земи ${cardsText(counts)}`}
      </button>
    </>
  );
}

/** Откуп: pick the one resource every other player hands over. */
function Monopoly({ onTake }: { onTake(resource: Resource): void }) {
  const [choice, setChoice] = useState<Resource>();
  return (
    <>
      <p className="action-hint">Која суровина ја сакаш од сите?</p>
      <ul className="trade-tiles">
        {resources.map((resource) => (
          <li key={resource} className="trade-count" data-terrain={resource}>
            <button type="button" className="trade-tile" aria-pressed={choice === resource} onClick={() => setChoice(resource)}>
              <ResourceMark resource={resource} />
              <span className="trade-word">{terrainWord[resource]}</span>
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="button button-wide" disabled={!choice} onClick={() => choice && onTake(choice)}>
        {choice ? `Земи ја сета ${terrainWord[choice]}` : "Избери суровина"}
      </button>
    </>
  );
}

/** Buying a Развојна карта: its price, or what is missing. */
function Buy({ game, hand, onBuy }: { game: GameView; hand: Hand; onBuy(): void }) {
  const block = buyBlock(game, hand);
  return (
    <div className="dev-buy">
      <button type="button" className="build-option dev-buy-button" disabled={!!block} onClick={onBuy}>
        <span className="build-name">Купи карта</span>
        <CardList cards={costs.devCard} />
        {block && <span className="build-why">{"short" in block ? <>фали <CardList cards={block.short} /></> : "нема повеќе"}</span>}
      </button>
      {!block && <p className="dev-deck">Добиваш случајна карта од купот (уште {game.deck as number}).</p>}
    </div>
  );
}

/** The Пат picked so far for a Патна екипа, drawn faint in the player's colour until both are placed. */
export function RoadGhosts({ roads, colour }: { roads: readonly Edge[]; colour?: Seat["colour"] }) {
  return (
    <g className="pieces piece-ghost" data-colour={colour}>
      {roads.map((edge) => (
        <Road key={edge} edge={edge} />
      ))}
    </g>
  );
}

/** At the end, every Знаменитост bought, with its owner and its fact. */
export function VictoryPointReveal({ game, players }: { game: GameView; players: readonly Seat[] }) {
  const owned = players.flatMap((player, i) =>
    (game.devCards[i] as DevCard[]).filter(isVictoryPointCard).map((landmark) => ({ landmark, player })),
  );
  if (!owned.length) return null;
  return (
    <section className="game-panel landmarks" aria-labelledby="landmarks-title">
      <h2 id="landmarks-title">Скриените Знаменитости</h2>
      <ul className="dev-list">
        {owned.map(({ landmark, player }) => {
          const fact = victoryPointFacts[landmark];
          return (
            <li key={landmark} className="dev-card dev-landmark landmark-reveal" data-colour={player.colour}>
              <CardMark kind="victoryPoint" />
              <div className="dev-body">
                <h3 className="dev-name">{landmark}</h3>
                <p className="landmark-owner">
                  <span className="swatch" aria-hidden />
                  {player.nickname} · +1 поен
                </p>
                <p className="dev-fact">{fact.text}</p>
                {fact.source && (
                  <a className="fact-source" href={fact.source} target="_blank" rel="noreferrer">
                    Извор
                  </a>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
