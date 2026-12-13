import {
  PHASE_TINT,
  PHASE_ABBR,
  RATING_WORDS,
  MOOD_LABELS,
  type Phase,
} from "@/lib/daymode/content";
import type { Entry } from "./logic";
import { prettyDate } from "./logic";

const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const CHARCOAL = "#1C1C1C";

export type PhaseBand = { phase: Phase; from: number; to: number };

// A cycle scatter chart: dots placed by cycle day, dashed line per phase average.
// `field` selects which entry value to plot; `labels` labels the y-axis 1–5.
export function CycleMap({
  entries,
  len,
  bands,
  field,
  labels,
  ariaLabel,
}: {
  entries: Entry[];
  len: number;
  bands: PhaseBand[];
  field: "rating" | "mood";
  labels: Record<number, string>;
  ariaLabel: string;
}) {
  const val = (e: Entry) => (field === "rating" ? e.rating : e.mood) ?? null;
  return (
    <svg viewBox="0 0 320 140" className="w-full" role="img" aria-label={ariaLabel}>
      {bands.map((b) => {
        const x = ((b.from - 1) / len) * 300 + 10;
        const w = ((b.to - b.from + 1) / len) * 300;
        const pts = entries.filter(
          (e) => val(e) != null && e.cycleDay && e.cycleDay >= b.from && e.cycleDay <= b.to,
        );
        const vs = pts.map((e) => val(e)!);
        const m = vs.length ? avg(vs) : undefined;
        return (
          <g key={b.phase}>
            <rect x={x} y={10} width={w} height={110} fill={PHASE_TINT[b.phase]} />
            <text x={x + w / 2} y={22} textAnchor="middle" fontSize="11" fill="#6B655D">
              {PHASE_ABBR[b.phase]}
            </text>
            {m !== undefined && (
              <line
                x1={x}
                x2={x + w}
                y1={120 - ((m - 1) / 4) * 100}
                y2={120 - ((m - 1) / 4) * 100}
                stroke={CHARCOAL}
                strokeDasharray="4 3"
              />
            )}
          </g>
        );
      })}
      {entries
        .filter((e) => val(e) != null && e.cycleDay && e.cycleDay <= len)
        .map((e) => (
          <circle
            key={e.date}
            cx={((e.cycleDay! - 0.5) / len) * 300 + 10}
            cy={120 - ((val(e)! - 1) / 4) * 100}
            r={3.5}
            fill={CHARCOAL}
            stroke="#fff"
          >
            <title>{`${prettyDate(e.date)}: ${labels[val(e)!]} (cycle day ${e.cycleDay})`}</title>
          </circle>
        ))}
      {[1, 2, 3, 4, 5].map((r) => (
        <text
          key={r}
          x={4}
          y={124 - ((r - 1) / 4) * 100}
          fontSize="9"
          textAnchor="end"
          fill="#6B655D"
        >
          {labels[r]}
        </text>
      ))}
      <text x={10} y={136} fontSize="11" fill="#6B655D">
        Day 1
      </text>
      <text x={310} y={136} fontSize="11" textAnchor="end" fill="#6B655D">
        {len}
      </text>
    </svg>
  );
}

export { RATING_WORDS, MOOD_LABELS };
