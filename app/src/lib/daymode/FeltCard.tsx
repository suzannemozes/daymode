// ============================================================
// DAY MODE — "How you felt" card
// ============================================================
import { useMemo } from "react";
import type { Phase } from "./content";
import type { Entry } from "./logic";
import { Bar, BLUE, Card, avg, comparisonsFor } from "./charts";

export function FeltCard({ entries }: { entries: Entry[] }) {
  const felt = useMemo(() => {
    const days = entries.filter((e) => e.felt && !e.backfilled);
    const m = new Map<Phase, number[]>();
    for (const e of days)
      if (e.phase) {
        const arr = m.get(e.phase) ?? [];
        arr.push(e.felt!);
        m.set(e.phase, arr);
      }
    return {
      days,
      cmp: comparisonsFor(days, (e) => e.felt!),
      phases: [...m.entries()]
        .filter(([, a]) => a.length >= 2)
        .map(([p, a]) => ({ phase: p, avg: avg(a), n: a.length })),
    };
  }, [entries]);

  return (
    <Card
      title="How you felt"
      expl="Average how-you-felt rating for each pair, biggest difference first."
    >
      {felt.days.length < 5 ? (
        <p className="">Rate how you felt on {5 - felt.days.length} more days and this appears.</p>
      ) : (
        <>
          <div className="space-y-2">
            {felt.cmp.map((c) => {
              const ay = avg(c.yes.map((e) => e.felt!));
              const an = avg(c.no.map((e) => e.felt!));
              return (
                <div key={c.label} className="space-y-1">
                  <Bar
                    label={c.label}
                    value={ay}
                    max={5}
                    color={BLUE}
                    note={`${ay.toFixed(1)} · ${c.yes.length}d`}
                  />
                  <Bar
                    label="Otherwise"
                    value={an}
                    max={5}
                    color="#D8D2C7"
                    note={`${an.toFixed(1)} · ${c.no.length}d`}
                  />
                </div>
              );
            })}
          </div>
          {felt.phases.length > 0 && (
            <>
              <p className="dm-label mt-4">Felt by cycle phase</p>
              <div className="mt-2 space-y-2">
                {felt.phases.map((p) => (
                  <Bar
                    key={p.phase}
                    label={p.phase}
                    value={p.avg}
                    max={5}
                    color={BLUE}
                    note={`${p.avg.toFixed(1)} · ${p.n}d`}
                  />
                ))}
              </div>
            </>
          )}
        </>
      )}
    </Card>
  );
}
