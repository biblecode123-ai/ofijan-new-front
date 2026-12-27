/**
 * The rows of answer bubbles every exam student knows, printed faintly behind
 * the hero card. A few are filled in gold as the page opens. Decoration only.
 */
/** Columns count back from the right edge, clear of the heading on every width. */
const FILLED = [
  { row: 4, column: -2, delay: 0.3 },
  { row: 7, column: -1, delay: 0.6 },
];
const CELL = 56;
const LETTERS = ["A", "B", "C", "D"];

export default function AnswerSheet({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" focusable="false" className={className} width="100%" height="100%">
      <defs>
        <pattern id="answer-bubbles" width={CELL * 4} height={CELL} patternUnits="userSpaceOnUse">
          {LETTERS.map((letter, i) => (
            <g key={letter} transform={`translate(${i * CELL + CELL / 2} ${CELL / 2})`}>
              <circle r="17" fill="none" stroke="#594fb6" strokeWidth="1.25" />
              <text textAnchor="middle" dy="5" fill="#594fb6" fontSize="14" fontWeight="600" className="font-display">
                {letter}
              </text>
            </g>
          ))}
        </pattern>
      </defs>
      {/* Drawn from the right edge, so dots and rows line up on any screen. */}
      <svg x="100%" overflow="visible">
        <rect x={-CELL * 40} width={CELL * 40} height={CELL * 30} fill="url(#answer-bubbles)" opacity="0.2" />
        {FILLED.map(({ row, column, delay }) => (
          <circle
            key={`${row}${column}`}
            cx={column * CELL + CELL / 2}
            cy={row * CELL + CELL / 2}
            r="17"
            className="answer-bubble fill-gold max-lg:hidden"
            style={{ animationDelay: `${delay}s` }}
          />
        ))}
      </svg>
    </svg>
  );
}
