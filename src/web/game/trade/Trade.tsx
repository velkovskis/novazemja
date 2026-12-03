import { useState } from "react";
import type { GameView, Intent, Seat } from "../../../protocol";
import type { Resource } from "../../../rules/board";
import type { Hand } from "../../../rules/setup";
import { portRate, terrainWord } from "../../words";
import { ResourceMark } from "../Cards";
import { cardsText, listText, resources } from "../logText";
import { bankRates, missing, ownPorts } from "./rates";
import "./trade.css";

type TradeProps = { game: GameView; players: readonly Seat[]; seat: number; sendIntent(intent: Intent): void };
type PartProps = TradeProps & { hand: Hand };

const total = (cards: Partial<Hand>) => resources.reduce((n, resource) => n + (cards[resource] ?? 0), 0);

/**
 * Trading after the roll: the current player offers cards to the others, picks one who accepted,
 * or trades with the Бит Пазар and their Премини; the others answer an open offer.
 */
export function Trade(props: TradeProps) {
  const { game, seat } = props;
  if (game.phase !== "build") return null;
  const hand = game.hands[seat] as Hand;
  if (game.current === seat) return <MyTrade {...props} hand={hand} />;
  return game.offer ? <Answer {...props} hand={hand} /> : null;
}

/** Cards with their glyph and words: „[дрво] 2 дрво“. */
function CardWords({ cards }: { cards: Partial<Hand> }) {
  return (
    <span className="card-words">
      {resources
        .filter((resource) => (cards[resource] ?? 0) > 0)
        .map((resource) => (
          <span key={resource} className="card-words-item">
            <ResourceMark resource={resource} />
            {cards[resource]} {terrainWord[resource]}
          </span>
        ))}
    </span>
  );
}

/** The current player's trading: closed by default; an open offer shows who answered. */
function MyTrade(props: PartProps) {
  const [tab, setTab] = useState<"players" | "bank" | "none">();
  const shown = tab ?? (props.game.offer ? "players" : "none");
  const toggle = (next: "players" | "bank") => setTab(shown === next ? "none" : next);
  return (
    <section className="game-panel trade" aria-labelledby="trade-title">
      <h2 id="trade-title">Тргувај</h2>
      <div className="trade-tabs" role="group" aria-label="Со кого тргуваш">
        <button type="button" className="trade-tab" aria-pressed={shown === "players"} onClick={() => toggle("players")}>
          Со играчите
        </button>
        <button type="button" className="trade-tab" aria-pressed={shown === "bank"} onClick={() => toggle("bank")}>
          Бит Пазар
        </button>
      </div>
      {/* A fresh composer once an offer opens or closes: the old picks no longer fit the cards in hand. */}
      {shown === "players" && <Offering key={props.game.offer ? "open" : "none"} {...props} />}
      {shown === "bank" && <BankTrade {...props} />}
    </section>
  );
}

/** Composing an offer to all the others, or, once it is open, their answers and the trade with one who accepted. */
function Offering({ game, players, seat, hand, sendIntent }: PartProps) {
  const offer = game.offer;
  const [editing, setEditing] = useState(false);
  const [give, setGive] = useState<Partial<Hand>>({});
  const [get, setGet] = useState<Partial<Hand>>({});

  if (offer && !editing) {
    const lacking = total(missing(hand, offer.give)) > 0;
    const others = players.flatMap((player, i) => (i === seat ? [] : [{ ...player, i }]));
    return (
      <>
        <dl className="trade-deal">
          <dt>Даваш</dt>
          <dd>
            <CardWords cards={offer.give} />
          </dd>
          <dt>Бараш</dt>
          <dd>
            <CardWords cards={offer.get} />
          </dd>
        </dl>
        {lacking && <p className="panel-error">Веќе ги немаш сите карти што ги нудиш. Промени ја понудата.</p>}
        <ul className="trade-answers" aria-label="Одговори">
          {others.map((player) => {
            const accepted = offer.accepted.includes(player.i);
            return (
              <li key={player.i} className="trade-answer" data-colour={player.colour}>
                <span className="swatch" aria-hidden />
                <span className="trade-answer-name">{player.nickname}</span>
                {accepted ? (
                  <button type="button" className="button button-primary" disabled={lacking} onClick={() => sendIntent({ type: "closeTrade", partner: player.i })}>
                    Замени се
                  </button>
                ) : (
                  <span className="trade-answer-word">{offer.declined.includes(player.i) ? "одби" : "уште одлучува"}</span>
                )}
              </li>
            );
          })}
        </ul>
        {offer.accepted.length === 0 && <p className="action-hint">Кој прифати, тука добива копче „Замени се“.</p>}
        <button
          type="button"
          className="button button-wide"
          onClick={() => {
            setGive(offer.give);
            setGet(offer.get);
            setEditing(true);
          }}
        >
          Промени ја понудата
        </button>
      </>
    );
  }

  const ready = total(give) > 0 && total(get) > 0;
  return (
    <>
      <p className="action-hint">Сите други ја гледаат понудата. Ти избираш со кој од оние што ќе прифатат се менуваш.</p>
      <CountPicker legend="Даваш" cards={give} other={get} limit={hand} onChange={setGive} />
      <CountPicker legend="Бараш" cards={get} other={give} onChange={setGet} />
      <button
        type="button"
        className="button button-wide"
        disabled={!ready}
        onClick={() => {
          sendIntent({ type: "offerTrade", give, get });
          setGive({});
          setGet({});
          setEditing(false);
        }}
      >
        {ready ? `Понуди ${cardsText(give)} за ${cardsText(get)}` : "Избери што даваш и што бараш"}
      </button>
      {offer && (
        <button type="button" className="button button-quiet" onClick={() => setEditing(false)}>
          Остави ја старата понуда
        </button>
      )}
    </>
  );
}

type CountPickerProps = {
  legend: string;
  cards: Partial<Hand>;
  /** The other side of the offer: a resource there can't be picked here. */
  other: Partial<Hand>;
  /** The most of each resource there is to pick. */
  limit?: Hand;
  onChange(cards: Partial<Hand>): void;
};

/** One side of an offer: tap a resource for one more, „−“ under it for one less. */
function CountPicker({ legend, cards, other, limit, onChange }: CountPickerProps) {
  const change = (resource: Resource, by: number) => {
    const { [resource]: n = 0, ...rest } = cards;
    onChange(n + by > 0 ? { ...rest, [resource]: n + by } : rest);
  };
  return (
    <fieldset className="trade-side">
      <legend>{legend}</legend>
      <ul className="trade-tiles">
        {resources.map((resource) => {
          const n = cards[resource] ?? 0;
          const word = terrainWord[resource];
          return (
            <li key={resource} className="trade-count" data-terrain={resource} data-picked={n > 0 || undefined}>
              <button
                type="button"
                className="trade-tile"
                aria-label={`${legend} ${n} ${word}: додај една`}
                disabled={(other[resource] ?? 0) > 0 || (limit !== undefined && n >= limit[resource])}
                onClick={() => change(resource, 1)}
              >
                <ResourceMark resource={resource} />
                <span className="trade-n">{n}</span>
                <span className="trade-word">{word}</span>
              </button>
              <button type="button" className="trade-less" aria-label={`Една ${word} помалку`} disabled={n === 0} onClick={() => change(resource, -1)}>
                −
              </button>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}

/** Four of a kind for one card at the Бит Пазар, or fewer at the player's Премини. */
function BankTrade({ game, seat, hand, sendIntent }: PartProps) {
  const rates = bankRates(game, seat);
  const own = ownPorts(game, seat);
  const [give, setGive] = useState<Resource>();
  const [get, setGet] = useState<Resource>();
  const rate = give && rates[give];
  return (
    <>
      <p className="action-hint">
        {own.length > 0 ? (
          <>
            Твои Премини: <strong>{listText(own.map((port) => `${port.name} ${portRate(port)}`))}</strong>. Секоја друга суровина: 4 за 1.
          </>
        ) : (
          <>Секоја суровина: 4 исти карти за 1. Село на Премин дава подобро.</>
        )}
      </p>
      <fieldset className="trade-side">
        <legend>Даваш (колку за 1)</legend>
        <ul className="trade-tiles">
          {resources.map((resource) => (
            <li key={resource} className="trade-count" data-terrain={resource}>
              <button
                type="button"
                className="trade-tile"
                aria-pressed={give === resource}
                aria-label={`Дај ${rates[resource].rate} ${terrainWord[resource]}`}
                disabled={hand[resource] < rates[resource].rate}
                onClick={() => {
                  setGive(give === resource ? undefined : resource);
                  if (get === resource) setGet(undefined);
                }}
              >
                <ResourceMark resource={resource} />
                <span className="trade-n">{rates[resource].rate}</span>
                <span className="trade-word">{terrainWord[resource]}</span>
              </button>
            </li>
          ))}
        </ul>
      </fieldset>
      <fieldset className="trade-side">
        <legend>Добиваш 1</legend>
        <ul className="trade-tiles">
          {resources.map((resource) => (
            <li key={resource} className="trade-count" data-terrain={resource}>
              <button
                type="button"
                className="trade-tile"
                aria-pressed={get === resource}
                disabled={give === resource}
                onClick={() => setGet(get === resource ? undefined : resource)}
              >
                <ResourceMark resource={resource} />
                <span className="trade-word">{terrainWord[resource]}</span>
              </button>
            </li>
          ))}
        </ul>
      </fieldset>
      <button
        type="button"
        className="button button-wide"
        disabled={!rate || !get}
        onClick={() => {
          if (!give || !get) return;
          sendIntent({ type: "bankTrade", give, get, ...(rate?.port && { port: rate.port }) });
          setGive(undefined);
          setGet(undefined);
        }}
      >
        {rate && get
          ? `Дај ${rate.rate} ${terrainWord[give!]} за 1 ${terrainWord[get]}${rate.port ? ` на Премин ${rate.port}` : ""}`
          : "Избери што даваш и што добиваш"}
      </button>
    </>
  );
}

/** Another player's open offer, as this player answers it: what they would get and give. */
function Answer({ game, players, seat, hand, sendIntent }: PartProps) {
  const offer = game.offer!;
  const from = players[game.current]!;
  const short = missing(hand, offer.get);
  const lacking = total(short) > 0;
  const accepted = offer.accepted.includes(seat);
  const declined = offer.declined.includes(seat);
  return (
    <section className="game-panel trade" aria-labelledby="trade-title" data-colour={from.colour}>
      <h2 id="trade-title" className="trade-from">
        <span className="swatch" aria-hidden />
        Понуда од {from.nickname}
      </h2>
      <dl className="trade-deal">
        <dt>Добиваш</dt>
        <dd>
          <CardWords cards={offer.give} />
        </dd>
        <dt>Даваш</dt>
        <dd>
          <CardWords cards={offer.get} />
        </dd>
      </dl>
      {lacking && (
        <p className="action-hint">
          Немаш доволно: фали {cardsText(short)}.
        </p>
      )}
      <div className="trade-answer-row" role="group" aria-label="Твој одговор">
        <button
          type="button"
          className="button trade-choice"
          aria-pressed={accepted}
          disabled={lacking && !accepted}
          onClick={() => sendIntent({ type: "answerOffer", accept: true })}
        >
          Прифати
        </button>
        <button type="button" className="button trade-choice" aria-pressed={declined} onClick={() => sendIntent({ type: "answerOffer", accept: false })}>
          Одбиј
        </button>
      </div>
      {accepted && <p className="action-hint">Чекаш: {from.nickname} избира со кого ќе се замени. Може и да се предомислиш.</p>}
      {declined && <p className="action-hint">Не сакаш оваа замена. Може да се предомислиш додека понудата е отворена.</p>}
    </section>
  );
}
