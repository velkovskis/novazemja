import type { GameView, Seat } from "../../../protocol";
import { awardWord } from "./awardText";
import { CardMark } from "./marks";
import "./cards.css";

/** In a player's tile: their unplayed Развојни карти and Сонце played, then the awards they hold. */
export function PlayerCards({ game, player }: { game: GameView; player: number }) {
  const unplayed = game.devCards[player]!;
  const cards = typeof unplayed === "number" ? unplayed : unplayed.length;
  const knights = game.knights[player]!;
  const road = game.longestRoad === player;
  const army = game.largestArmy === player;
  if (!cards && !knights && !road && !army) return null;
  return (
    <span className="player-cards">
      {cards > 0 && (
        <span className="player-mark" role="img" title="Развојни карти" aria-label={`${cards} ${cards === 1 ? "Развојна карта" : "Развојни карти"}`}>
          <CardMark kind="card" />
          {cards}
        </span>
      )}
      {knights > 0 && (
        <span className="player-mark" role="img" title="Одиграни Сонца" aria-label={`одиграл ${knights} Сонце`}>
          <CardMark kind="knight" />
          {knights}
        </span>
      )}
      {road && (
        <span className="player-award" role="img" title={awardWord.longestRoad.name} aria-label={awardWord.longestRoad.name}>
          <CardMark kind="roadBuilding" />
        </span>
      )}
      {army && (
        <span className="player-award" role="img" title={awardWord.largestArmy.name} aria-label={awardWord.largestArmy.name}>
          <CardMark kind="knight" />
        </span>
      )}
    </span>
  );
}

/** Under the scores: who holds Најдолг пат and Сончева страна (+2 each); nothing while nobody does. */
export function AwardHolders({ game, players }: { game: GameView; players: readonly Seat[] }) {
  const held = (["longestRoad", "largestArmy"] as const).flatMap((award) => {
    const holder = game[award];
    return holder === null ? [] : [{ award, player: players[holder]! }];
  });
  if (!held.length) return null;
  return (
    <ul className="awards" aria-label="Награди">
      {held.map(({ award, player }) => (
        <li key={award} className="award" data-colour={player.colour}>
          <span className="player-award" aria-hidden>
            <CardMark kind={award === "longestRoad" ? "roadBuilding" : "knight"} />
          </span>
          <span className="award-name">{awardWord[award].name}</span>
          <span className="swatch" aria-hidden />
          <span className="award-holder">{player.nickname}</span>
        </li>
      ))}
    </ul>
  );
}
