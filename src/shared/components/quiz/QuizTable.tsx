import React from "react";
import type { QuizTableSpec } from "@/shared/lib/quizChart";

/** A quiz question's data table. Keep identical in ofijan-cms and ofijan-new-front. */
export function QuizTable({ table, className }: { table: QuizTableSpec | null | undefined; className?: string }) {
  if (!table || (table.headers.length === 0 && table.rows.length === 0)) return null;
  return (
    <figure className={className} data-testid="quiz-table">
      {table.caption && <figcaption className="mb-2 text-sm font-semibold">{table.caption}</figcaption>}
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full border-collapse text-sm">
          {table.headers.length > 0 && (
            <thead>
              <tr>
                {table.headers.map((h, i) => (
                  <th key={i} scope="col" className="border-b bg-black/[0.03] px-3 py-2 text-left font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
          )}
          <tbody>
            {table.rows.map((row, ri) => (
              <tr key={ri} className="even:bg-black/[0.02]">
                {row.map((cell, ci) => (
                  <td key={ci} className="border-b px-3 py-2 tabular-nums">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

export default QuizTable;
