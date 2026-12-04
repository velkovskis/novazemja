/** Where a die's dots sit, on a 3 × 3 grid of 0..2. */
const dots: Record<number, [number, number][]> = {
  1: [[1, 1]],
  2: [[0, 0], [2, 2]],
  3: [[0, 0], [1, 1], [2, 2]],
  4: [[0, 0], [2, 0], [0, 2], [2, 2]],
  5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]],
  6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]],
};

function Die({ value }: { value: number }) {
  return (
    <svg className="die" viewBox="0 0 40 40" aria-hidden>
      <rect x="2" y="2" width="36" height="36" rx="8" />
      {dots[value]!.map(([col, row]) => (
        <circle key={`${col}${row}`} cx={10 + col * 10} cy={10 + row * 10} r="3.6" />
      ))}
    </svg>
  );
}

/** The last roll: two dice and their sum; `who` names whoever rolled it. */
export function Dice({ dice, who }: { dice?: [number, number]; who?: string }) {
  if (!dice) return <p className="dice dice-none">Уште никој не фрлил.</p>;
  const total = dice[0] + dice[1];
  return (
    <div className="dice" role="img" aria-label={`${who} фрли ${dice[0]} и ${dice[1]}: ${total}`}>
      <Die value={dice[0]} />
      <Die value={dice[1]} />
      <span className="dice-total" data-seven={total === 7 || undefined}>
        {total}
      </span>
      {who && <span className="dice-who">{who}</span>}
    </div>
  );
}
