import { useState } from "react";

/** The Домаќин's way to end the Соба, asked once more before it goes. */
export function EndRoom({ onEnd }: { onEnd(): void }) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button type="button" className="button button-quiet" onClick={() => setAsking(true)}>
        Заврши ја Собата
      </button>
    );
  }
  return (
    <div className="end-confirm" role="group" aria-labelledby="end-question">
      <p id="end-question">Да ја завршиме Собата? Ќе се избрише за сите и играта не може да продолжи.</p>
      <div className="end-actions">
        <button type="button" className="button button-primary" onClick={onEnd}>
          Заврши ја
        </button>
        <button type="button" className="button" onClick={() => setAsking(false)} autoFocus>
          Не, остани
        </button>
      </div>
    </div>
  );
}
