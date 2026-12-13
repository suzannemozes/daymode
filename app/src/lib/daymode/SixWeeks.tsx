// ============================================================
// DAY MODE — "The last six weeks, lined up" chart
// ============================================================
import { useMemo } from "react";
import { PHASE_TINT, RATING_WORDS } from "./content";
import type { Entry } from "./logic";
import { prettyDate } from "./logic";
import { BLUE, BRONZE, CHARCOAL, Card } from "./charts";

const DOTS = [
  { key: "moved", label: "Moved", y: 150 },
  { key: "sex", label: "Sex", y: 160 },
  { key: "irl", label: "People", y: 170 },
  { key: "plunge", label: "Plunge", y: 180 },
] as const;

export function SixWeeks({ entries }: { entries: Entry[] }) {
  const last42 = useMemo(
    () => [...entries].sort((a, b) => a.date.localeCompare(b.date)).slice(-42),
    [entries],
  );

  return (
    <Card
      title="The last six weeks, lined up"
      expl="Read down a column: the night before, your writing, and how the day went. Tap or hover a day for details."
    >
      <svg viewBox="0 0 360 218" className="w-full" role="img" aria-label="Last six weeks">
        {last42.map((e, i) => {
          const x = (i / Math.max(41, last42.length - 1)) * 292 + 58;
          const w = Math.max(3, 292 / Math.max(42, last42.length) - 1);
          return (
            <g key={e.date}>
              <title>{`${prettyDate(e.date)} · ${e.backfilled ? "logged later" : (e.mode ?? "–")}${e.backfilled ? "" : ` · sleep ${e.sleepHours}h · ${e.drinks === 6 ? "6+" : e.drinks} drinks`} · ${e.rating ? RATING_WORDS[e.rating] : "not rated"}`}</title>
              <rect x={x} y={10} width={w} height={8} fill={e.phase ? PHASE_TINT[e.phase] : "#eee"}>
                <title>{`${prettyDate(e.date)} · ${e.phase ?? "no phase"}`}</title>
              </rect>
              {e.rating && (
                <circle cx={x + w / 2} cy={38 - ((e.rating - 1) / 4) * 20} r={2.5} fill={CHARCOAL}>
                  <title>{`${prettyDate(e.date)} · ${RATING_WORDS[e.rating]}`}</title>
                </circle>
              )}
              {e.writing !== undefined &&
                e.writing !== null &&
                (e.writing > 0 ? (
                  <rect
                    x={x}
                    y={70 - (e.writing / 100) * 25}
                    width={w}
                    height={(e.writing / 100) * 25}
                    fill={BRONZE}
                  >
                    <title>{`${prettyDate(e.date)} · ${e.writing} min writing`}</title>
                  </rect>
                ) : (
                  <circle cx={x + w / 2} cy={68} r={2.5} fill="none" stroke={BRONZE}>
                    <title>{`${prettyDate(e.date)} · rest day`}</title>
                  </circle>
                ))}
              {!e.backfilled && (
                <rect
                  x={x}
                  y={95 - (e.sleepHours / 10) * 22}
                  width={w}
                  height={(e.sleepHours / 10) * 22}
                  fill={BLUE}
                >
                  <title>{`${prettyDate(e.date)} · ${e.sleepHours}h sleep`}</title>
                </rect>
              )}
              {!e.backfilled && (
                <rect
                  x={x}
                  y={130 - (Math.min(e.drinks, 6) / 6) * 22}
                  width={w}
                  height={(Math.min(e.drinks, 6) / 6) * 22}
                  fill="#eb6834"
                >
                  <title>{`${prettyDate(e.date)} · ${e.drinks === 6 ? "6+" : e.drinks} drinks`}</title>
                </rect>
              )}
              {DOTS.map((d) =>
                e[d.key] === true ? (
                  <circle key={d.key} cx={x + w / 2} cy={d.y} r={2.5} fill={CHARCOAL}>
                    <title>{`${prettyDate(e.date)} · ${d.label.toLowerCase()}`}</title>
                  </circle>
                ) : null,
              )}
            </g>
          );
        })}
        <line
          x1={58}
          x2={350}
          y1={95 - (8 / 10) * 22}
          y2={95 - (8 / 10) * 22}
          stroke="#D8D2C7"
          strokeDasharray="3 3"
        />
        {DOTS.map((d) => (
          <text key={d.label} x={10} y={d.y + 3} fontSize="8" fill="#6B655D">
            {d.label.toUpperCase()}
          </text>
        ))}
        <text x={10} y={198} fontSize="11" fill="#6B655D">
          WRITING TIME · ○ = REST DAY
        </text>
        <text x={10} y={212} fontSize="11" fill="#6B655D">
          {last42.length ? prettyDate(last42[0]!.date) : ""}
        </text>
        <text x={350} y={212} fontSize="11" textAnchor="end" fill="#6B655D">
          {last42.length ? prettyDate(last42[last42.length - 1]!.date) : ""}
        </text>
      </svg>
    </Card>
  );
}
