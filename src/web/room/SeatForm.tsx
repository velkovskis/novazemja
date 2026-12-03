import { useState, type FormEvent } from "react";
import { colours, type Colour, type Seat } from "../../protocol";
import { colourWord } from "../words";

/** Nickname and a free colour, then `action`. Colours taken by `players` show who has them. */
export function SeatForm({
  players,
  action,
  disabled,
  onSubmit,
}: {
  players: Seat[];
  action: string;
  disabled: boolean;
  onSubmit(nickname: string, colour: Colour): void;
}) {
  const takenBy = (colour: Colour) => players.find((p) => p.colour === colour)?.nickname;
  const [nickname, setNickname] = useState("");
  const [picked, setPicked] = useState<Colour>();
  // A colour someone else took meanwhile is no longer a choice.
  const colour = picked && !takenBy(picked) ? picked : colours.find((c) => !takenBy(c));
  const name = nickname.trim();

  function submit(event: FormEvent) {
    event.preventDefault();
    if (name && colour) onSubmit(name, colour);
  }

  return (
    <form className="seat-form" onSubmit={submit}>
      <label className="field-label" htmlFor="nickname">
        Твоето име
      </label>
      <input
        id="nickname"
        className="text-input"
        value={nickname}
        onChange={(e) => setNickname(e.target.value)}
        maxLength={20}
        autoComplete="nickname"
        autoCapitalize="words"
        enterKeyHint="go"
        required
      />
      <fieldset className="colour-picker">
        <legend className="field-label">Твојата боја</legend>
        {colours.map((c) => {
          const owner = takenBy(c);
          return (
            <label key={c} className="colour-option" data-colour={c} data-taken={owner !== undefined || undefined}>
              <input type="radio" name="colour" value={c} checked={colour === c} disabled={owner !== undefined} onChange={() => setPicked(c)} />
              <span className="swatch" aria-hidden />
              <span className="colour-name">{colourWord[c]}</span>
              {owner !== undefined && <span className="colour-owner">{owner}</span>}
            </label>
          );
        })}
      </fieldset>
      <button type="submit" className="button button-primary" disabled={disabled || !name || !colour}>
        {action}
      </button>
    </form>
  );
}
