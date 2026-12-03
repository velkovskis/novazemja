import { useState } from "react";
import { dealNumbers } from "../rules/board";
import { Board } from "./board/Board";
import { FactPlate } from "./FactPlate";

/** Temporary page: a freshly dealt board to look at, until the game screen replaces it. */
export function App() {
  const [numbers, setNumbers] = useState(() => dealNumbers(Math.random));
  const [selected, setSelected] = useState<string>();
  return (
    <div className="app">
      <header className="app-header">
        <h1>Нова земја</h1>
        <button type="button" onClick={() => setNumbers(dealNumbers(Math.random))}>
          Ново делење
        </button>
      </header>
      <main className="app-main">
        <Board numbers={numbers} storm="Охридско Езеро" selected={selected} onHexTap={setSelected} />
        <FactPlate hexName={selected} number={selected === undefined ? undefined : numbers[selected]} />
      </main>
    </div>
  );
}
