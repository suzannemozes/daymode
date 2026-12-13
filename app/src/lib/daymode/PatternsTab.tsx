import { useMemo, useState } from "react";
import {
  MODES,
  PHASE_ABBR,
  RATING_WORDS,
  MOOD_LABELS,
  type Mode,
  type Phase,
} from "@/lib/daymode/content";
import type { Entry, Settings } from "./logic";
import { ageFrom, cycleLengths, lutealOf, lowMoodPattern, sortedPeriods } from "./logic";
import { toCSV } from "./storage";
import { CycleMap } from "./CycleMap";
import { Bar, BLUE, Card, DUSK, avg, comparisonsFor } from "./charts";
import { FeltCard } from "./FeltCard";
import { SixWeeks } from "./SixWeeks";

export function PatternsTab({
  entries,
  periods,
  settings,
}: {
  entries: Entry[];
  periods: string[];
  settings: Settings;
}) {
  // Backfilled days have no morning inputs, so they can't join the
  // sleep/drinks/energy/movement comparisons or the writing-flow analysis.
  const rated = entries.filter((e) => e.rating && !e.backfilled);
  // Backfilled days DO have a rating and a phase, so they stay in the cycle
  // charts and phase averages.
  const ratedWithBackfill = entries.filter((e) => e.rating);
  const [copied, setCopied] = useState(false);

  // ---- rating comparisons ----
  const comparisons = useMemo(() => comparisonsFor(rated, (e) => e.rating!), [rated]);

  const phaseAvgs = useMemo(() => {
    const m = new Map<Phase, number[]>();
    for (const e of ratedWithBackfill)
      if (e.phase) {
        const arr = m.get(e.phase) ?? [];
        arr.push(e.rating!);
        m.set(e.phase, arr);
      }
    return [...m.entries()]
      .filter(([, a]) => a.length >= 2)
      .map(([p, a]) => ({ phase: p, avg: avg(a), n: a.length }));
  }, [ratedWithBackfill]);

  const recipe = useMemo(() => {
    const fives = rated.filter((e) => e.rating === 5);
    if (!fives.length) return null;
    const phases = new Map<Phase, number>();
    for (const e of fives) if (e.phase) phases.set(e.phase, (phases.get(e.phase) ?? 0) + 1);
    const topPhase = [...phases.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    return {
      n: fives.length,
      sleep: avg(fives.map((e) => e.sleepHours)),
      quality: avg(fives.map((e) => e.sleepQuality)),
      drinks: avg(fives.map((e) => e.drinks)),
      phase: topPhase,
    };
  }, [rated]);

  // ---- writing flow ----
  const withWriting = entries.filter(
    (e) => !e.backfilled && e.writing !== undefined && e.writing !== null,
  );
  const writingFlow = useMemo(() => {
    if (withWriting.length < 5) return null;
    const conds: { label: string; sentence: string; with: Entry[]; without: Entry[] }[] = [
      {
        label: "moving your body the day before",
        sentence: "After moving your body the day before",
        with: withWriting.filter((e) => e.moved === true),
        without: withWriting.filter((e) => e.moved === false),
      },
      {
        label: "no drinks",
        sentence: "After a night with no drinks",
        with: withWriting.filter((e) => e.drinks === 0),
        without: withWriting.filter((e) => e.drinks > 0),
      },
      {
        label: "8+ hours sleep",
        sentence: "After 8 or more hours of sleep",
        with: withWriting.filter((e) => e.sleepHours >= 8),
        without: withWriting.filter((e) => e.sleepHours < 8),
      },
      {
        label: "sleep quality 4–5",
        sentence: "After good sleep quality",
        with: withWriting.filter((e) => e.sleepQuality >= 4),
        without: withWriting.filter((e) => e.sleepQuality < 4),
      },
      {
        label: "morning energy 4–5",
        sentence: "After waking with good energy",
        with: withWriting.filter((e) => e.energy >= 4),
        without: withWriting.filter((e) => e.energy < 4),
      },
      {
        label: "sex the day before",
        sentence: "After sex the day before",
        with: withWriting.filter((e) => e.sex === true),
        without: withWriting.filter((e) => e.sex === false),
      },
      {
        label: "time with people in person the day before",
        sentence: "After real-life time with people the day before",
        with: withWriting.filter((e) => e.irl === true),
        without: withWriting.filter((e) => e.irl === false),
      },
      {
        label: "a cold plunge the day before",
        sentence: "After a cold plunge the day before",
        with: withWriting.filter((e) => e.plunge === true),
        without: withWriting.filter((e) => e.plunge === false),
      },
    ];
    return conds
      .map((c) => ({
        ...c,
        w: avg(c.with.map((e) => e.writing!)),
        wo: avg(c.without.map((e) => e.writing!)),
        n: c.with.length,
      }))
      .filter((c) => c.with.length >= 2 && c.without.length >= 2 && c.w - c.wo >= 10)
      .sort((a, b) => b.w - b.wo - (a.w - a.wo))
      .slice(0, 3);
  }, [withWriting]);

  // ---- chart data ----
  const writingByMode = useMemo(() => {
    const m = new Map<Mode, number[]>();
    for (const e of withWriting)
      if (e.mode) {
        const arr = m.get(e.mode) ?? [];
        arr.push(e.writing!);
        m.set(e.mode, arr);
      }
    return (["Peak", "Steady", "Wind-down", "Restore"] as Mode[]).map((mode) => ({
      mode,
      avg: avg(m.get(mode) ?? []),
      n: (m.get(mode) ?? []).length,
    }));
  }, [withWriting]);

  const len = useMemo(() => {
    const valid = cycleLengths(sortedPeriods(periods))
      .filter((l) => l >= 15 && l <= 90)
      .slice(-3);
    return valid.length >= 2 ? Math.round(avg(valid)) : settings.usualLength;
  }, [periods, settings.usualLength]);

  const phaseBands = useMemo(() => {
    const lut = lutealOf(settings);
    const ov = len - lut;
    const defs: { phase: Phase; from: number; to: number }[] = [
      { phase: "Menstrual", from: 1, to: Math.min(5, len) },
      { phase: "Follicular", from: 6, to: Math.max(6, ov - 2) },
      { phase: "Ovulatory", from: ov - 1, to: ov },
      { phase: "Early luteal", from: ov + 1, to: len - 5 },
      { phase: "Late luteal", from: len - 4, to: len },
    ];
    return defs.filter((d) => d.to >= d.from);
  }, [len, settings]);

  const phaseAvgFor = (p: Phase) => phaseAvgs.find((x) => x.phase === p)?.avg;

  const drinksRows = useMemo(() => {
    const buckets: { label: string; min: number; max: number }[] = [
      { label: "None", min: 0, max: 0 },
      { label: "1", min: 1, max: 1 },
      { label: "2", min: 2, max: 2 },
      { label: "3", min: 3, max: 3 },
      { label: "4 or more", min: 4, max: 6 },
    ];
    return buckets.map((b) => {
      const days = rated.filter((e) => e.drinks >= b.min && e.drinks <= b.max);
      return { label: b.label, avg: avg(days.map((e) => e.rating!)), n: days.length };
    });
  }, [rated]);

  const modeRows = useMemo(() => {
    const m = new Map<Mode, number[]>();
    for (const e of rated)
      if (e.mode) {
        const arr = m.get(e.mode) ?? [];
        arr.push(e.rating!);
        m.set(e.mode, arr);
      }
    return (["Peak", "Steady", "Wind-down", "Restore"] as Mode[]).map((mode) => ({
      mode,
      avg: avg(m.get(mode) ?? []),
      n: (m.get(mode) ?? []).length,
    }));
  }, [rated]);

  const copyForClaude = async () => {
    const age = ageFrom(settings.dob);
    const lens = cycleLengths(sortedPeriods(periods));
    const ageLine = age === null ? "Age: not set" : `Age: ${age}`;
    const cycleLine = lens.length
      ? `Cycle lengths: ${lens.join(", ")}`
      : "Cycle lengths: none logged yet";
    const legend =
      "day_rating = did the important work get done (1-5). felt_rating = how she felt (1-5). sex_day_before, irl_day_before and cold_plunge_day_before describe the day before the check-in.";
    const csv = toCSV(entries, periods);
    try {
      await navigator.clipboard.writeText(`${legend}\n${ageLine}\n${cycleLine}\n${csv}`);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  if (rated.length < 5) {
    return <p className="dm-card">Rate {5 - rated.length} more days and patterns appear.</p>;
  }

  const maxRatingAvg = 5;
  const maxWriting = Math.max(100, ...writingByMode.map((w) => w.avg));

  return (
    <div className="space-y-4">
      {lowMoodPattern(entries, periods) && (
        <div className="dm-card" style={{ borderLeft: "6px solid #A884B4" }}>
          <p className="dm-label">A pattern worth noticing</p>
          <h2 className="dm-head text-2xl font-bold">
            Low mood has gathered around your period two cycles running.
          </h2>
          <p>
            That's common for women with ADHD, and it's treatable. It's worth showing a clinician;
            your History and the mood chart below are exactly the daily record they'd want to see.
          </p>
        </div>
      )}
      {rated.length >= 10 && (
        <div className="dm-card">
          <button type="button" onClick={copyForClaude} className="dm-btn">
            Copy my data for Claude
          </button>
          {copied && (
            <p className="mt-2">
              Copied. Paste it into Claude and ask what leads to your best days.
            </p>
          )}
        </div>
      )}

      {/* What helps your writing flow */}
      <Card
        title="What helps your writing flow"
        expl="What tends to come before your easier writing days."
      >
        {!writingFlow ? (
          <p className="">
            After {5 - withWriting.length} more days with writing time logged, this shows what tends
            to come before your easier writing days.
          </p>
        ) : writingFlow.length === 0 ? (
          <p className="">
            Nothing stands out yet across {withWriting.length} days, which is useful too: your
            writing isn't hostage to any one thing. Check back in a week or two.
          </p>
        ) : (
          <>
            <ul className="space-y-2">
              {writingFlow.map((c) => (
                <li key={c.label}>
                  {c.sentence}, your writing time averages about {Math.round(c.w)} minutes, compared
                  with about {Math.round(c.wo)} otherwise ({c.n} days).
                </li>
              ))}
            </ul>
            <p className="dm-note mt-2">
              These are levers, not report cards. Pick one to lean on this week.
            </p>
          </>
        )}
      </Card>

      {/* How you felt */}
      <FeltCard entries={entries} />

      {/* Rating comparisons */}
      <Card
        title="What makes a day the important work gets done"
        expl="Average rating of whether the important work got done, for each pair, biggest difference first."
      >
        <div className="space-y-2">
          {comparisons.map((c) => {
            const ay = avg(c.yes.map((e) => e.rating!));
            const an = avg(c.no.map((e) => e.rating!));
            return (
              <div key={c.label} className="space-y-1">
                <Bar
                  label={c.label}
                  value={ay}
                  max={maxRatingAvg}
                  color={BLUE}
                  note={`${ay.toFixed(1)} · ${c.yes.length}d`}
                />
                <Bar
                  label="Otherwise"
                  value={an}
                  max={maxRatingAvg}
                  color="#D8D2C7"
                  note={`${an.toFixed(1)} · ${c.no.length}d`}
                />
              </div>
            );
          })}
        </div>
      </Card>

      {/* Rating by phase */}
      <Card
        title="Rating by cycle phase"
        expl="Average day rating in each phase (phases with 2+ days)."
      >
        <div className="space-y-2">
          {phaseAvgs.map((p) => (
            <Bar
              key={p.phase}
              label={p.phase}
              value={p.avg}
              max={maxRatingAvg}
              color={BLUE}
              note={`${p.avg.toFixed(1)} · ${p.n}d`}
            />
          ))}
        </div>
      </Card>

      {recipe && (
        <Card title="Great day recipe" expl={`Across ${recipe.n} days rated Great.`}>
          <p className="">
            About {recipe.sleep.toFixed(1)} hours of sleep, sleep quality{" "}
            {recipe.quality.toFixed(1)}/5, {recipe.drinks.toFixed(1)} drinks on average
            {recipe.phase ? `, most often in the ${recipe.phase.toLowerCase()} phase` : ""}.
          </p>
        </Card>
      )}

      {/* 1) Writing time by mode */}
      {withWriting.length >= 5 && (
        <Card
          title="Writing time by mode"
          expl="Average minutes on days you logged, rest days included. This shows how much each kind of day tends to hold, so you can plan kindly."
        >
          <div className="space-y-2">
            {writingByMode
              .filter((w) => w.n > 0)
              .map((w) => (
                <Bar
                  key={w.mode}
                  label={w.mode}
                  value={w.avg}
                  max={maxWriting}
                  color={MODES[w.mode].color}
                  note={w.avg < 8 ? `mostly rest · ${w.n}d` : `~${Math.round(w.avg)} min · ${w.n}d`}
                />
              ))}
          </div>
        </Card>
      )}

      {/* 2) Cycle scatter */}
      <Card
        title="Where good and rough days fall in your cycle"
        expl="Each dot is a rated day, placed by cycle day. Dashed line = that phase's average. M menstrual · F follicular · O ovulatory · EL early luteal · LL late luteal."
      >
        <CycleMap
          entries={ratedWithBackfill}
          len={len}
          bands={phaseBands}
          field="rating"
          labels={RATING_WORDS}
          ariaLabel="Ratings by cycle day"
        />
      </Card>

      {/* 2b) Mood cycle scatter */}
      {entries.filter((e) => e.mood && e.cycleDay).length >= 5 && (
        <Card
          title="Mood across your cycle"
          expl="Each dot is your morning mood, placed by cycle day. Dashed line = that phase's average. Two cycles of this is exactly the record a clinician would want to see."
        >
          <CycleMap
            entries={entries}
            len={len}
            bands={phaseBands}
            field="mood"
            labels={MOOD_LABELS}
            ariaLabel="Mood by cycle day"
          />
        </Card>
      )}

      {/* 3) Last six weeks */}
      <SixWeeks entries={entries} />

      {/* 4) Drinks */}
      <Card
        title="Drinks the night before → how the day went"
        expl="Average day rating (1 rough to 5 great) and number of days."
      >
        <div className="space-y-2">
          {drinksRows.map((r) => (
            <Bar
              key={r.label}
              label={r.label}
              value={r.avg}
              max={5}
              color={DUSK}
              note={r.n ? `${r.avg.toFixed(1)} · ${r.n}d` : "no days yet"}
            />
          ))}
        </div>
      </Card>

      {/* 5) Was the mode right */}
      <Card
        title="Was the mode right?"
        expl="If the rules work, Peak days rate highest and Restore days lowest. If not, the scoring needs adjusting."
      >
        <div className="space-y-2">
          {modeRows
            .filter((m) => m.n > 0)
            .map((m) => (
              <Bar
                key={m.mode}
                label={m.mode}
                value={m.avg}
                max={5}
                color={MODES[m.mode].color}
                note={`${m.avg.toFixed(1)} · ${m.n}d`}
              />
            ))}
        </div>
      </Card>
    </div>
  );
}
