// ============================================================
// DAY MODE — shared chart pieces (bars, cards, comparisons)
// ============================================================
import type { Entry } from "./logic";

// Gallery chart palette
export const BRONZE = "#8A5A2B";
export const CHARCOAL = "#1C1C1C";
export const BLUE = "#4861AC";
export const DUSK = "#C0604A";

export const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);

export type Comparison = { label: string; yes: Entry[]; no: Entry[]; diff: number };

// "Yes vs not yesterday" comparisons for any 1–5 value (the work rating or how
// you felt). Each side needs 2+ days. A day with no answer is left out of the
// comparison entirely, never counted as "no".
export function comparisonsFor(list: Entry[], value: (e: Entry) => number): Comparison[] {
  const cands = [
    {
      label: "No drinks",
      yes: list.filter((e) => e.drinks === 0),
      no: list.filter((e) => e.drinks > 0),
    },
    {
      label: "8+ hours sleep",
      yes: list.filter((e) => e.sleepHours >= 8),
      no: list.filter((e) => e.sleepHours < 8),
    },
    {
      label: "Sleep quality 4–5",
      yes: list.filter((e) => e.sleepQuality >= 4),
      no: list.filter((e) => e.sleepQuality < 4),
    },
    {
      label: "Energy 4–5",
      yes: list.filter((e) => e.energy >= 4),
      no: list.filter((e) => e.energy < 4),
    },
    {
      label: "Moved the day before",
      yes: list.filter((e) => e.moved === true),
      no: list.filter((e) => e.moved === false),
    },
    {
      label: "Sex the day before",
      yes: list.filter((e) => e.sex === true),
      no: list.filter((e) => e.sex === false),
    },
    {
      label: "People in person the day before",
      yes: list.filter((e) => e.irl === true),
      no: list.filter((e) => e.irl === false),
    },
    {
      label: "Cold plunge the day before",
      yes: list.filter((e) => e.plunge === true),
      no: list.filter((e) => e.plunge === false),
    },
  ];
  return cands
    .filter((c) => c.yes.length >= 2 && c.no.length >= 2)
    .map((c) => ({ ...c, diff: avg(c.yes.map(value)) - avg(c.no.map(value)) }))
    .sort((a, b) => b.diff - a.diff);
}

export function Bar({
  label,
  value,
  max,
  color,
  note,
}: {
  label: string;
  value: number;
  max: number;
  color: string;
  note: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="dm-label w-28 shrink-0 truncate text-[0.7rem]">{label}</span>
      <div className="h-2.5 flex-1" style={{ background: "var(--line)" }}>
        <div
          className="h-2.5"
          style={{ width: `${max > 0 ? (value / max) * 100 : 0}%`, backgroundColor: color }}
        />
      </div>
      <span className="dm-note w-24 shrink-0 text-right text-xs" style={{ fontStyle: "normal" }}>
        {note}
      </span>
    </div>
  );
}

export function Card({
  title,
  expl,
  children,
}: {
  title: string;
  expl: string;
  children: React.ReactNode;
}) {
  return (
    <div className="dm-card">
      <p className="dm-label">{title}</p>
      <p className="dm-note mb-3">{expl}</p>
      {children}
    </div>
  );
}
