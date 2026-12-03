import { useMemo, useRef, useState } from "react";
import type { GameView, Intent, PlayerView, RoomInfo, Seat } from "../../protocol";
import type { Corner, Edge } from "../../rules/board";
import { lacking, type Hand as Cards } from "../../rules/setup";
import { costs, type Piece } from "../../rules/turn";
import { Board, type Tappable } from "../board/Board";
import { errorText } from "../errors";
import { terrainWord } from "../words";
import { FactPlate } from "../FactPlate";
import { CardList, Hand } from "./Cards";
import { Dice } from "./Dice";
import { Discard } from "./Discard";
import { Log } from "./Log";
import { cardCount, pieceWord } from "./logText";
import { buildSpots, cardTaken, setupCorners, setupRoads, stormVictims } from "./moves";
import { Pieces } from "./Pieces";
import { Players } from "./Players";
import { turnStatus } from "./status";
import { Trade } from "./trade/Trade";
import { DevCards, VictoryPointReveal, RoadGhosts } from "./cards/DevCards";
import { roadBuildingSpots, type PlayCard } from "./cards/playable";
import "./game.css";

export type GameScreenProps = {
  view: PlayerView;
  seat: number;
  room: RoomInfo;
  sendIntent(intent: Intent): void;
  /** The last refusal from the server, as sent (rules messages are English). */
  error?: string;
};

const pieceOrder: readonly Piece[] = ["road", "settlement", "city"];

/** What the player has picked on the way to a move; forgotten after every move anyone makes. `card` is a Развојна карта being played. */
type Picks = { setupAt?: Corner; piece?: Piece; stormHex?: string; card?: PlayCard; roads?: Edge[] };

/** The game in play: status, scores, the board with legal moves, the player's cards and actions, and the log. */
export function GameScreen({ view, seat, room, sendIntent, error }: GameScreenProps) {
  const game = view.game!;
  const players = room.players;
  const hand = game.hands[seat] as Cards;
  const mine = game.current === seat;
  const status = turnStatus(game, players, seat);

  // A new log entry means a move went through: drop half-made picks, which may no longer be legal.
  const moveKey = `${view.log.length}:${JSON.stringify(view.log.at(-1) ?? null)}`;
  const [picked, setPicked] = useState<{ key: string; picks: Picks }>({ key: moveKey, picks: {} });
  const picks = picked.key === moveKey ? picked.picks : {};
  const board = useRef<HTMLDivElement>(null);
  const pick = (next: Picks) => {
    setPicked({ key: moveKey, picks: next });
    // On a phone the actions sit below the board: bring the board back into view to tap where the piece goes.
    if (next.piece || next.card === "roadBuilding") board.current?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  const [fact, setFact] = useState<string>();

  // The log never says which card a steal took; thief and victim see it as the change in their own hand.
  const seen = useRef<{ key: string; hand: Cards; stolen?: string }>({ key: moveKey, hand });
  if (seen.current.key !== moveKey) {
    const last = view.log.at(-1);
    let stolen: string | undefined;
    if (last?.intent.type === "moveStorm" && last.intent.from !== undefined && (last.player === seat || last.intent.from === seat)) {
      const taken = cardTaken(seen.current.hand, hand);
      const word = taken && terrainWord[taken];
      if (word) stolen = last.player === seat ? `Зеде ${word} од ${players[last.intent.from]?.nickname}.` : `${players[last.player]?.nickname} ти зеде ${word}.`;
    }
    seen.current = { key: moveKey, hand, stolen };
  }

  const spots = useMemo(
    () => Object.fromEntries(pieceOrder.map((piece) => [piece, buildSpots(game, seat, piece)])) as Record<Piece, string[]>,
    [game, seat],
  );
  const lastRoll = useMemo(() => view.log.findLast((entry) => entry.dice), [view.log]);

  let corners: Tappable<Corner> | undefined;
  let edges: Tappable<string> | undefined;
  let onHexTap: ((name: string) => void) | undefined = (name) => setFact(name === fact ? undefined : name);
  let selected = fact;
  if (mine && game.phase === "setup") {
    const { setupAt } = picks;
    if (setupAt === undefined) corners = { at: setupCorners(game), onTap: (corner) => pick({ setupAt: corner }) };
    else edges = { at: setupRoads(game, setupAt), onTap: (road) => sendIntent({ type: "placeSetup", settlement: setupAt, road }) };
  } else if (mine && game.phase === "build" && picks.piece) {
    const piece = picks.piece;
    const targets = { at: spots[piece], onTap: (at: string) => sendIntent({ type: "build", piece, at }) };
    if (piece === "road") edges = targets;
    else corners = targets;
  } else if (mine && game.phase === "build" && picks.card === "roadBuilding") {
    // A Патна екипа: the first tap picks a Пат, the second plays the card with both.
    const roads = picks.roads ?? [];
    edges = {
      at: roadBuildingSpots(game, seat, roads),
      onTap: (road) =>
        roads.length ? sendIntent({ type: "playDevCard", card: "roadBuilding", roads: [...roads, road] }) : pick({ card: "roadBuilding", roads: [road] }),
    };
  } else if (mine && game.phase === "storm") {
    onHexTap = (name) => {
      setFact(name);
      if (name !== game.storm) pick({ stormHex: name });
    };
    selected = picks.stormHex ?? fact;
  }
  // While a piece is being placed, a tap that misses its target must not open a fact plate instead.
  if (corners || edges) onHexTap = undefined;

  return (
    <>
      <header className="app-header game-header">
        <h1>Нова земја</h1>
        <p className="status" data-mine={status.mine || undefined} data-colour={players[game.current]?.colour} role="status">
          <span className="swatch" aria-hidden />
          {status.text}
        </p>
      </header>
      <main className="game">
        <Players game={game} players={players} seat={seat} />
        <div className="game-board" ref={board}>
          <Board numbers={game.numbers} storm={game.storm} selected={selected} onHexTap={onHexTap} corners={corners} edges={edges}>
            <Pieces
              game={game}
              players={players}
              ghost={picks.setupAt === undefined ? undefined : { corner: picks.setupAt, colour: players[seat]!.colour }}
            />
            {picks.roads && <RoadGhosts roads={picks.roads} colour={players[seat]!.colour} />}
          </Board>
        </div>
        <div className="game-side">
          <section className="game-panel actions" aria-label="Потег">
            {error && (
              <p className="panel-error" role="alert">
                {errorText(error)}
              </p>
            )}
            {seen.current.stolen && <p className="action-hint stolen">{seen.current.stolen}</p>}
            <Actions game={game} players={players} seat={seat} picks={picks} pick={pick} spots={spots} lastRoll={lastRoll} sendIntent={sendIntent} />
          </section>
          <Trade key={game.current} game={game} players={players} seat={seat} sendIntent={sendIntent} />
          {game.phase !== "over" && <Hand hand={hand} />}
          {game.phase === "over" ? (
            <VictoryPointReveal game={game} players={players} />
          ) : (
            <DevCards game={game} seat={seat} hand={hand} picked={picks.card} roads={picks.roads} pick={pick} sendIntent={sendIntent} />
          )}
          <FactPlate hexName={selected} number={selected === undefined ? undefined : game.numbers[selected]} />
          <Log log={view.log} players={players} />
        </div>
      </main>
    </>
  );
}

type ActionsProps = {
  game: GameView;
  players: readonly Seat[];
  seat: number;
  picks: Picks;
  pick(picks: Picks): void;
  spots: Record<Piece, string[]>;
  lastRoll?: PlayerView["log"][number];
  sendIntent(intent: Intent): void;
};

/** What the player can do now, or what the game is waiting for. */
function Actions({ game, players, seat, picks, pick, spots, lastRoll, sendIntent }: ActionsProps) {
  const mine = game.current === seat;
  const hand = game.hands[seat] as Cards;
  const dice = <Dice dice={lastRoll?.dice} who={lastRoll && players[lastRoll.player]?.nickname} />;

  switch (game.phase) {
    case "over":
      return <Results game={game} players={players} />;
    case "setup":
      if (!mine) {
        return <p className="action-hint">Секој поставува по две Села, секое со Пат: прво по ред, потоа наназад. Второто Село носи по една карта од секое поле до него.</p>;
      }
      return picks.setupAt === undefined ? (
        <p className="action-hint">Допри бела точка на таблата за твоето Село. Две Села не стојат едно до друго.</p>
      ) : (
        <>
          <p className="action-hint">Сега допри каде оди Патот, до Селото.</p>
          <button type="button" className="button" onClick={() => pick({})}>
            Друго место за Село
          </button>
        </>
      );
    case "roll":
      return (
        <>
          {dice}
          {mine && (
            <button type="button" className="button button-primary button-wide roll-button" onClick={() => sendIntent({ type: "roll" })}>
              Фрли ги коцките
            </button>
          )}
        </>
      );
    case "discard": {
      const owed = game.toDiscard[seat]!;
      return (
        <>
          {dice}
          {owed > 0 ? (
            <Discard hand={hand} owed={owed} onDiscard={(cards) => sendIntent({ type: "discard", cards })} />
          ) : (
            <p className="action-hint">Кој има повеќе од 7 карти, враќа половина. Потоа {players[game.current]?.nickname} го носи Невремето.</p>
          )}
        </>
      );
    }
    case "storm": {
      if (!mine) return dice;
      const hex = picks.stormHex;
      if (hex === undefined) {
        return (
          <>
            {dice}
            <p className="action-hint">
              Допри поле каде оди Невремето. Таму нема да се раѓа додека не се помести. Не може да остане на {game.storm}.
            </p>
          </>
        );
      }
      const victims = stormVictims(game, seat, hex);
      return (
        <>
          {dice}
          <p className="action-hint">
            Невремето оди на <strong>{hex}</strong>.{victims.length > 0 && " Од кого земаш една карта?"}
          </p>
          <div className="action-row">
            {victims.length === 0 ? (
              <button type="button" className="button button-primary button-wide" onClick={() => sendIntent({ type: "moveStorm", hex })}>
                Однеси го тука
              </button>
            ) : (
              victims.map((victim) => (
                <button
                  key={victim}
                  type="button"
                  className="button player-button"
                  data-colour={players[victim]?.colour}
                  onClick={() => sendIntent({ type: "moveStorm", hex, from: victim })}
                >
                  <span className="swatch" aria-hidden />
                  {players[victim]?.nickname} · {cardCount(game.hands[victim] as number)}
                </button>
              ))
            )}
          </div>
        </>
      );
    }
    case "build":
      if (!mine) return dice;
      return (
        <>
          {dice}
          <div className="build-options" role="group" aria-label="Гради">
            {pieceOrder.map((piece) => {
              const short = lacking(hand, costs[piece]);
              const cantPay = Object.keys(short).length > 0;
              const nowhere = spots[piece].length === 0;
              return (
                <button
                  key={piece}
                  type="button"
                  className="build-option"
                  aria-pressed={picks.piece === piece}
                  disabled={cantPay || nowhere}
                  onClick={() => pick(picks.piece === piece ? {} : { piece })}
                >
                  <span className="build-name">{pieceWord[piece]}</span>
                  <CardList cards={costs[piece]} />
                  {cantPay ? (
                    <span className="build-why">
                      фали <CardList cards={short} />
                    </span>
                  ) : (
                    nowhere && <span className="build-why">нема место</span>
                  )}
                </button>
              );
            })}
          </div>
          {picks.piece && (
            <div className="action-row action-pick">
              <p className="action-hint">{picks.piece === "road" ? "Допри една од сивите линии на таблата." : "Допри бела точка на таблата."}</p>
              <button type="button" className="button button-quiet" onClick={() => pick({})}>
                Откажи
              </button>
            </div>
          )}
          <button type="button" className="button button-primary button-wide" onClick={() => sendIntent({ type: "endTurn" })}>
            Заврши го потегот
          </button>
        </>
      );
  }
}

/** The end of the game: the winner and everyone's final score, hidden Знаменитости now counted. */
function Results({ game, players }: { game: GameView; players: readonly Seat[] }) {
  const ranking = players.map((player, i) => ({ ...player, points: game.points[i]! })).sort((a, b) => b.points - a.points);
  return (
    <div className="results">
      <h2>{players[game.current]?.nickname} победи!</h2>
      <ol className="results-list">
        {ranking.map((player) => (
          <li key={player.nickname} data-colour={player.colour}>
            <span className="swatch" aria-hidden />
            <span className="results-name">{player.nickname}</span>
            <span className="results-points">{player.points}</span>
          </li>
        ))}
      </ol>
      <p className="action-hint">Сега се бројат и скриените Знаменитости.</p>
    </div>
  );
}
