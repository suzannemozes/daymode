import { useMemo, useState } from "react";
import {
  PHASE_TEXT,
  PHASE_SOURCES,
  LIFESTAGE_SOURCES,
  MODES,
  PHASE_TINT,
  PHASE_ABBR,
  PHASE_DEEP,
  mediumLine,
  type Mode,
} from "@/lib/daymode/content";
import {
  addDays,
  ageFrom,
  cycleInfo,
  lookAhead,
  modeFor,
  dayScore,
  prettyDate,
  todayISO,
  missedDays,
  type CycleInfo,
  type Entry,
  type Settings,
} from "./logic";
import { upsertEntry } from "./storage";
import { DayReview } from "./review";

const SLEEP_HOURS = [
  { label: "Under 6", v: 5 },
  { label: "6–7", v: 6.5 },
  { label: "7–8", v: 7.5 },
  { label: "8–9", v: 8.5 },
  { label: "9+", v: 9.5 },
];
const SLEEP_QUALITY = ["Awful", "Poor", "OK", "Good", "Great"];
const DRINKS = ["None", "1", "2", "3", "4", "5", "6+"];
const ENERGY = ["Empty", "Low", "Medium", "Good", "Buzzing"];
const MOOD = ["Very low", "Low", "OK", "Good", "Bright"];
const YES_NO = [
  { label: "Yes", v: 1 },
  { label: "Not yesterday", v: 0 },
];

function Chips({
  options,
  value,
  onChange,
}: {
  options: { label: string; v: number }[];
  value?: number | undefined;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.v}
          type="button"
          onClick={() => onChange(o.v)}
          className={`dm-chip ${value === o.v ? "on" : ""}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function dayName(ds: string): string {
  return new Date(ds + "T12:00").toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}

function BodyCard({
  info,
  age,
  settings,
}: {
  info: CycleInfo;
  age: number | null;
  settings: Settings;
}) {
  const [showSources, setShowSources] = useState(false);
  const phase = info.phase;
  const borderColor = phase ? PHASE_DEEP[phase] : "var(--line)";
  return (
    <div className="dm-card dm-settle" style={{ borderLeft: `6px solid ${borderColor}` }}>
      <p className="dm-label">Your body today{age !== null ? ` · age ${age}` : ""}</p>
      {info.menopause ? (
        <p className="mt-1 dm-note">Phases aren't shown right now.</p>
      ) : info.overdue ? (
        <>
          <h2 className="dm-head mt-1 text-2xl font-bold">
            Day {info.cycleDay} since your last period
          </h2>
          <p className="mt-1 dm-note">
            That's later than your usual cycle, so the app won't guess a phase. Tap the red "Period
            started" button at the top when it comes.
          </p>
        </>
      ) : !info.onLog ? (
        <p className="mt-1">Add the first day of your last period in Setup to see where you are.</p>
      ) : (
        phase && (
          <>
            <h2 className="dm-head mt-1 text-2xl font-bold">
              Day {info.cycleDay} of {info.len} · likely {phase.toLowerCase()}
            </h2>
            {info.periodDay && <p className="mt-1 font-medium">Period day {info.periodDay}.</p>}
            <p className="mt-2 dm-note" style={{ fontStyle: "normal" }}>
              {PHASE_TEXT[phase].hormones}
            </p>
            <p className="mt-1">{PHASE_TEXT[phase].adhd}</p>
          </>
        )
      )}
      {info.lifeNotes.map((n, i) => (
        <p
          key={i}
          className="mt-2 dm-note border-t pt-2"
          style={{ borderTopColor: "var(--line)", fontStyle: "normal" }}
        >
          {n}
        </p>
      ))}
      <button type="button" onClick={() => setShowSources((s) => !s)} className="dm-quiet mt-2">
        {showSources ? "Hide sources" : "Sources"}
      </button>
      {showSources && (
        <div className="mt-2 dm-note space-y-2 text-[0.9rem]">
          <p>
            {info.fromLog
              ? `Cycle length (${info.len} days) is the average of your last logged cycles.`
              : "Cycle length comes from Setup until you've logged a few periods."}{" "}
            The research is early and mostly small studies in younger women. A 2025 meta-analysis
            found no robust cycle effect on cognitive test scores; the clearer signal is mood and
            how hard things feel. Women vary a lot, so treat this as a reminder, not a rule, and not
            medical advice.
          </p>
          <ul className="list-disc space-y-1 pl-4">
            {PHASE_SOURCES.map((s) => (
              <li key={s.url}>
                <a className="underline" href={s.url} target="_blank" rel="noreferrer">
                  {s.label}
                </a>
              </li>
            ))}
            {info.lifeNotes.length > 0 &&
              LIFESTAGE_SOURCES.map((s) => (
                <li key={s.url}>
                  <a className="underline" href={s.url} target="_blank" rel="noreferrer">
                    {s.label}
                  </a>
                </li>
              ))}
          </ul>
        </div>
      )}
      {settings.cycleOn && !info.onLog && !info.menopause && (
        <p className="dm-note mt-2">Cycle tracking is on but no period is logged yet.</p>
      )}
    </div>
  );
}

export function TodayTab({
  entries,
  periods,
  settings,
  setEntries,
  setSettings,
}: {
  entries: Entry[];
  periods: string[];
  settings: Settings;
  setEntries: (e: Entry[]) => void;
  setSettings?: (s: Settings) => void;
}) {
  const today = todayISO();
  const info = useMemo(() => cycleInfo(today, periods, settings), [today, periods, settings]);
  const existing = entries.find((e) => e.date === today);
  const [sleepHours, setSleepHours] = useState<number | undefined>(existing?.sleepHours);
  const [sleepQuality, setSleepQuality] = useState<number | undefined>(existing?.sleepQuality);
  const [drinks, setDrinks] = useState<number | undefined>(existing?.drinks);
  const [energy, setEnergy] = useState<number | undefined>(existing?.energy);
  const [mood, setMood] = useState<number | undefined>(existing?.mood);
  const [moved, setMoved] = useState<boolean | undefined>(existing?.moved);
  const [sex, setSex] = useState<boolean | undefined>(existing?.sex);
  const [irl, setIrl] = useState<boolean | undefined>(existing?.irl);
  const [plunge, setPlunge] = useState<boolean | undefined>(existing?.plunge);
  const [result, setResult] = useState<Mode | null>(existing?.mode ?? null);

  // Missed-day prompt state.
  const [backfill, setBackfill] = useState<{
    date: string;
    rating: number | null;
    writing: number | undefined;
  } | null>(null);
  const [reviewed, setReviewed] = useState<Record<string, boolean>>({});
  const [reviewed2, setReviewed2] = useState<Record<string, boolean>>({});

  const canName =
    sleepHours !== undefined &&
    sleepQuality !== undefined &&
    drinks !== undefined &&
    energy !== undefined &&
    moved !== undefined &&
    mood !== undefined &&
    sex !== undefined &&
    irl !== undefined &&
    plunge !== undefined;

  const nameMode = () => {
    if (!canName) return;
    const score = dayScore(
      { sleepHours: sleepHours!, sleepQuality: sleepQuality!, drinks: drinks!, energy: energy! },
      info.adj,
    );
    const yesterday = entries.find((e) => e.date === addDays(today, -1));
    const prevMood = yesterday?.mood;
    const lowMood = mood === 1 || (mood! <= 2 && prevMood != null && prevMood <= 2);
    const mode = modeFor(score, energy!, mood!, prevMood);
    const entry: Entry = {
      date: today,
      sleepHours: sleepHours!,
      sleepQuality: sleepQuality!,
      drinks: drinks!,
      energy: energy!,
      mood: mood!,
      lowMood,
      moved: moved!,
      sex: sex!,
      irl: irl!,
      plunge: plunge!,
      felt: existing?.felt,
      writing: existing?.writing,
      cycleDay: info.onLog ? info.cycleDay : null,
      phase: info.phase,
      score,
      mode,
      rating: existing?.rating ?? null,
      sample: existing?.sample,
    };
    setEntries(upsertEntry(entry));
    setResult(mode);
  };

  const isEvening = new Date().getHours() >= 17;

  // ---------- missed days ----------
  const missed = useMemo(
    () => missedDays(entries, settings.skippedDays, today),
    [entries, settings.skippedDays, today],
  );

  const skipDays = (days: string[]) => {
    if (!setSettings) return;
    setSettings({
      ...settings,
      skippedDays: [...new Set([...(settings.skippedDays ?? []), ...days])].sort(),
    });
  };

  const saveBackfill = (
    b: { date: string; rating: number | null; writing: number | undefined },
    forgotten: boolean,
  ) => {
    const c = cycleInfo(b.date, periods, settings);
    const entry: Entry = {
      date: b.date,
      backfilled: true,
      rating: b.rating ?? null,
      writing: b.writing === undefined ? null : b.writing,
      forgotten: !!forgotten,
      cycleDay: c.onLog ? c.cycleDay : null,
      phase: c.phase,
      sleepHours: 0,
      sleepQuality: 0,
      drinks: 0,
      energy: 0,
    };
    setEntries(upsertEntry(entry, false));
    setBackfill(null);
  };

  // ---------- morning look-back ----------
  // A day in the last 3 (before today) lacking rating or writing answer, and
  // not forgotten. Suppressed while a missed-day prompt is showing.
  const lookback = [1, 2, 3]
    .map((i) => ({
      date: addDays(today, -i),
      entry: entries.find((e) => e.date === addDays(today, -i)),
    }))
    .find(
      (x) =>
        x.entry &&
        !x.entry.forgotten &&
        !reviewed[x.date] &&
        (x.entry.rating == null || x.entry.writing === undefined),
    );

  const saveLookback = (date: string, patch: Partial<Entry>) => {
    const e = entries.find((x) => x.date === date);
    if (!e) return;
    setEntries(upsertEntry({ ...e, ...patch }));
  };

  const todays = entries.find((e) => e.date === today);
  const todaysMode = todays?.mode ?? null;

  return (
    <div className="space-y-6">
      {settings.cycleOn && <BodyCard info={info} age={ageFrom(settings.dob)} settings={settings} />}

      {/* ---------- missed-day prompt ---------- */}
      {missed.length > 0 && !backfill && (
        <div className="dm-card dm-settle">
          <p className="dm-label">A missed day</p>
          <h2 className="dm-head text-2xl font-bold">
            {missed.length === 1 ? (
              <>You didn't check in on {dayName(missed[0]!)}.</>
            ) : (
              <>You didn't check in on {missed.length} days.</>
            )}
          </h2>
          <p className="dm-note mb-3">
            {missed.length === 1
              ? "That happens. Would you like to log how it went, or go straight to today?"
              : `Most recent: ${dayName(missed[missed.length - 1]!)}. That happens. Would you like to log how it went, or go straight to today?`}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="dm-btn"
              onClick={() =>
                setBackfill({
                  date: missed[missed.length - 1]!,
                  rating: null,
                  writing: undefined,
                })
              }
            >
              Log {missed.length === 1 ? "that day" : "the most recent"}
            </button>
            <button type="button" className="dm-btn outline" onClick={() => skipDays(missed)}>
              Go to today's check-in
            </button>
          </div>
        </div>
      )}

      {/* ---------- backfill logging card ---------- */}
      {backfill && (
        <div className="dm-card dm-settle">
          <p className="dm-label">Logging {dayName(backfill.date)}</p>
          <h2 className="dm-head text-2xl font-bold">How did that day go?</h2>
          <div className="mt-3">
            <DayReview
              dateISO={backfill.date}
              rating={backfill.rating}
              writing={backfill.writing}
              mode={null}
              askFelt={false}
              onRating={(v) => setBackfill({ ...backfill, rating: v })}
              onWriting={(m) => setBackfill({ ...backfill, writing: m })}
              onForget={() => saveBackfill(backfill, true)}
            />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              className="dm-btn"
              disabled={backfill.rating == null}
              onClick={() => saveBackfill(backfill, false)}
            >
              Save
            </button>
            <button
              type="button"
              className="dm-btn outline"
              onClick={() => {
                skipDays([backfill.date]);
                setBackfill(null);
              }}
            >
              Skip this day
            </button>
          </div>
          {backfill.rating == null && (
            <p className="dm-note mt-2">
              Tap how the day went to save, or "I don't remember" to let it go.
            </p>
          )}
        </div>
      )}

      {/* ---------- morning look-back (hidden while a missed day is unresolved) ---------- */}
      {missed.length === 0 && !backfill && lookback && lookback.entry && (
        <div className="dm-card">
          <p className="dm-label">Looking back</p>
          <h2 className="dm-head text-2xl font-bold">
            How did {lookback.date === addDays(today, -1) ? "yesterday" : prettyDate(lookback.date)}{" "}
            go?
          </h2>
          <p className="dm-note mb-2">
            You were in {lookback.entry.mode}. This is what teaches the patterns.
          </p>
          <DayReview
            dateISO={lookback.date}
            rating={lookback.entry.rating}
            felt={lookback.entry.felt}
            writing={lookback.entry.writing}
            mode={lookback.entry.mode}
            onRating={(v) => saveLookback(lookback.date, { rating: v })}
            onFelt={(v) => saveLookback(lookback.date, { felt: v })}
            onWriting={(m) => saveLookback(lookback.date, { writing: m })}
            onForget={() => {
              const e = lookback.entry!;
              if (e.writing === undefined) saveLookback(lookback.date, { writing: null });
              saveLookback(lookback.date, { forgotten: true });
              setReviewed({ ...reviewed, [lookback.date]: true });
            }}
          />
          {lookback.entry.rating != null && (
            <button
              type="button"
              className="dm-btn outline mt-3"
              onClick={() => {
                if (lookback.entry!.writing === undefined)
                  saveLookback(lookback.date, { writing: null });
                setReviewed({ ...reviewed, [lookback.date]: true });
              }}
            >
              Done
            </button>
          )}
        </div>
      )}

      {/* ---------- evening rating (hidden while a missed day is unresolved) ---------- */}
      {missed.length === 0 && !backfill && isEvening && existing && !reviewed2[today] && (
        <div className="dm-card dm-dark dm-settle">
          <p className="dm-label">Evening · the dark room</p>
          <h2 className="dm-head text-2xl font-bold">How did today go?</h2>
          <p className="dm-note mb-2">
            {existing.rating
              ? "Saved. Tap another to change it."
              : "Rate it now while it's fresh, and tomorrow won't ask."}
          </p>
          <DayReview
            dateISO={today}
            rating={existing.rating}
            felt={existing.felt}
            writing={existing.writing}
            mode={existing.mode}
            onRating={(v) => saveLookback(today, { rating: v })}
            onFelt={(v) => saveLookback(today, { felt: v })}
            onWriting={(m) => saveLookback(today, { writing: m })}
            onForget={() => {
              if (existing.writing === undefined) saveLookback(today, { writing: null });
              saveLookback(today, { forgotten: true });
              setReviewed2({ ...reviewed2, [today]: true });
            }}
          />
        </div>
      )}

      {/* ---------- morning check-in ---------- */}
      <div className="dm-card dm-settle">
        <p className="dm-label">Morning check-in</p>
        <h2 className="dm-head text-2xl font-bold">
          How are you arriving <em className="font-medium">today</em>?
        </h2>
        <div className="mt-2 space-y-4">
          <div>
            <p className="mb-2 font-medium">How many hours did you sleep?</p>
            <Chips options={SLEEP_HOURS} value={sleepHours} onChange={setSleepHours} />
          </div>
          <div>
            <p className="mb-2 font-medium">How well did you sleep?</p>
            <Chips
              options={SLEEP_QUALITY.map((l, i) => ({ label: l, v: i + 1 }))}
              value={sleepQuality}
              onChange={setSleepQuality}
            />
          </div>
          <div>
            <p className="mb-2 font-medium">Drinks last night?</p>
            <Chips
              options={DRINKS.map((l, i) => ({ label: l, v: i }))}
              value={drinks}
              onChange={setDrinks}
            />
          </div>
          <div>
            <p className="mb-2 font-medium">Energy right now?</p>
            <Chips
              options={ENERGY.map((l, i) => ({ label: l, v: i + 1 }))}
              value={energy}
              onChange={setEnergy}
            />
          </div>
          <div>
            <p className="mb-2 font-medium">Mood right now?</p>
            <Chips
              options={MOOD.map((l, i) => ({ label: l, v: i + 1 }))}
              value={mood}
              onChange={setMood}
            />
          </div>
          <div>
            <p className="mb-2 font-medium">Did you move your body yesterday?</p>
            <Chips
              options={YES_NO}
              value={moved === undefined ? undefined : moved ? 1 : 0}
              onChange={(v) => setMoved(v === 1)}
            />
          </div>
          <div>
            <p className="mb-2 font-medium">Did you have sex yesterday?</p>
            <Chips
              options={YES_NO}
              value={sex === undefined ? undefined : sex ? 1 : 0}
              onChange={(v) => setSex(v === 1)}
            />
          </div>
          <div>
            <p className="mb-1 font-medium">Did you spend time with people in person yesterday?</p>
            <p className="dm-note mb-2">
              Real-life time with friends, family, clients or community. Not screens.
            </p>
            <Chips
              options={YES_NO}
              value={irl === undefined ? undefined : irl ? 1 : 0}
              onChange={(v) => setIrl(v === 1)}
            />
          </div>
          <div>
            <p className="mb-2 font-medium">Did you cold plunge yesterday?</p>
            <Chips
              options={YES_NO}
              value={plunge === undefined ? undefined : plunge ? 1 : 0}
              onChange={(v) => setPlunge(v === 1)}
            />
          </div>
        </div>
        <div className="mt-4">
          <button type="button" disabled={!canName} onClick={nameMode} className="dm-btn">
            {todays ? "Update my mode" : "Name my mode"}
          </button>
        </div>
      </div>

      {todays && todaysMode && (
        <div className="dm-mode dm-settle" key={todaysMode}>
          <div className="strip" />
          <div className="inner">
            <p className="dm-label">
              Today · {new Date().toLocaleDateString("en-US", { month: "long", day: "numeric" })}
            </p>
            <div className="name">{todaysMode}</div>
            <div className="medium">
              <i>Medium:</i> {mediumLine(todays)}
            </div>
            <div className="rule" />
            <div className="advice">{MODES[todaysMode].advice}</div>
            {todays.lowMood && todaysMode === "Restore" && (
              <div className="advice" style={{ marginTop: 6 }}>
                Your mood is low{todays.mood === 1 ? "" : " for a second day"}, so Restore is the
                plan. Be gentle with yourself; the work will keep.
              </div>
            )}
            {settings.notion[todaysMode] ? (
              <a
                className="dm-btn outline"
                href={settings.notion[todaysMode]}
                target="_blank"
                rel="noreferrer"
              >
                Open my {todaysMode} list in Notion →
              </a>
            ) : (
              <p className="dm-note">
                Paste your Notion view link for {todaysMode} in Setup and a button appears here.
              </p>
            )}
          </div>
        </div>
      )}

      {settings.cycleOn &&
        (() => {
          const la = lookAhead(entries, info, periods, settings, today);
          if (!la) return null;
          const strong = la.days.filter((d) => d.tone === "strong");
          const lighter = la.days.filter((d) => d.tone === "lighter");
          const nextPeriod = la.days.find((d) => d.isNextPeriod);
          const range = (ds: typeof la.days) =>
            ds.length ? `${prettyDate(ds[0]!.date)} – ${prettyDate(ds[ds.length - 1]!.date)}` : "";
          return (
            <div className="dm-card">
              <p className="dm-label">The next two weeks</p>
              <h2 className="dm-head text-2xl font-bold">Plan the big asks for your strong days</h2>
              <div className="mt-3 grid grid-cols-7 gap-1 text-center text-xs">
                {la.days.map((d) => (
                  <div
                    key={d.date}
                    className="border p-1.5"
                    style={{
                      backgroundColor: d.phase ? PHASE_TINT[d.phase] : undefined,
                      outline: d.tone === "strong" ? "2px solid #C79232" : undefined,
                      opacity: d.tone === "lighter" ? 0.6 : 1,
                      borderColor: "var(--line)",
                    }}
                  >
                    <div className="font-medium">{prettyDate(d.date).split(",")[0]}</div>
                    <div>{Number(d.date.split("-")[2])}</div>
                    <div>{d.phase ? PHASE_ABBR[d.phase] : ""}</div>
                    {d.isNextPeriod && <div className="font-bold">● P</div>}
                  </div>
                ))}
              </div>
              <p className="dm-note mt-2">
                Legend: {strong.length > 0 && "gold outline = likely strong · "}
                {lighter.length > 0 && "faded = likely lighter · "}● P = expected period
              </p>
              {strong.length > 0 && (
                <p className="mt-2">
                  Likely strong: {range(strong)}. Good for pitches, client calls, interviews and big
                  asks.
                </p>
              )}
              {lighter.length > 0 && (
                <p className="mt-1">
                  Likely lighter: {range(lighter)}. Keep these roomy: editing, admin, replies, rest.
                </p>
              )}
              {nextPeriod && (
                <p className="mt-1">Next period expected around {prettyDate(nextPeriod.date)}.</p>
              )}
              <p className="dm-note mt-2">
                {la.ownPattern
                  ? "Based on how your own days have gone in each phase."
                  : "Based on general research for now; once you've rated a few weeks, it switches to your own pattern."}
                {info.periSignal
                  ? " Your cycles have been varying lately, so treat this as a loose sketch."
                  : ""}{" "}
                Sleep and drinks still decide each actual day.
              </p>
            </div>
          );
        })()}
    </div>
  );
}
