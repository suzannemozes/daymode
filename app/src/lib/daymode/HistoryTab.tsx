import { useState } from "react";
import { Fragment } from "react";
import { RATING_WORDS, writingLabel, MODES, MOOD_LABELS } from "@/lib/daymode/content";
import type { Entry } from "./logic";
import { prettyDate } from "./logic";
import { upsertEntry } from "./storage";
import { DayReview } from "./review";

const yesNo = (v: boolean | undefined): string => (v === true ? "Yes" : v === false ? "No" : "–");

export function HistoryTab({
  entries,
  setEntries,
}: {
  entries: Entry[];
  setEntries: (e: Entry[]) => void;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const sorted = [...entries].sort((a, b) => b.date.localeCompare(a.date));

  const save = (date: string, patch: Partial<Entry>) => {
    const e = entries.find((x) => x.date === date);
    if (e) setEntries(upsertEntry({ ...e, ...patch }));
  };

  return (
    <div className="dm-card">
      <h2 className="dm-head text-2xl font-bold">History</h2>
      {!entries.length ? (
        <p className="dm-note mt-2">Your check-ins will show here.</p>
      ) : (
        <div>
          <table className="dm-table tight mt-2">
            <thead>
              <tr>
                <th>Date</th>
                <th>Mode</th>
                <th>Sleep</th>
                <th>Drinks</th>
                <th>Mood</th>
                <th>Moved</th>
                <th>Sex</th>
                <th>People</th>
                <th>Plunge</th>
                <th>Cycle</th>
                <th>Writing</th>
                <th>Felt</th>
                <th>Work</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((e) => (
                <Fragment key={e.date}>
                  <tr>
                    <td className="whitespace-nowrap">{e.date.slice(5)}</td>
                    <td>
                      {e.backfilled ? (
                        <i className="dm-note">logged later</i>
                      ) : (
                        <span
                          className="inline-flex items-center gap-1.5"
                          style={e.mode ? { color: MODES[e.mode].color } : undefined}
                        >
                          <span
                            className="inline-block h-2.5 w-2.5 rounded-full"
                            style={{
                              backgroundColor: e.mode ? MODES[e.mode].color : "transparent",
                            }}
                          />
                          {e.mode ?? "–"}
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap">
                      {e.backfilled ? "" : `${e.sleepHours}h · ${e.sleepQuality}/5`}
                    </td>
                    <td>{e.backfilled ? "" : e.drinks >= 6 ? "6+" : e.drinks}</td>
                    <td>{e.backfilled ? "" : e.mood ? MOOD_LABELS[e.mood] : ""}</td>
                    <td>
                      {e.backfilled ? "" : e.moved === true ? "Yes" : e.moved === false ? "–" : ""}
                    </td>
                    <td>{yesNo(e.sex)}</td>
                    <td>{yesNo(e.irl)}</td>
                    <td>{yesNo(e.plunge)}</td>
                    <td>{e.cycleDay ? `D${e.cycleDay}` : "–"}</td>
                    <td>{e.writing != null ? writingLabel(e.writing) : ""}</td>
                    <td>{e.felt ? RATING_WORDS[e.felt] : "–"}</td>
                    <td>
                      <button
                        type="button"
                        onClick={() => setOpen(open === e.date ? null : e.date)}
                        className="dm-chip"
                        style={{ padding: "3px 8px", minHeight: 32, fontSize: ".85rem" }}
                      >
                        {e.rating ? RATING_WORDS[e.rating] : "Rate"}
                      </button>
                    </td>
                  </tr>
                  {open === e.date && (
                    <tr>
                      <td colSpan={13} style={{ borderTop: "1px solid var(--line)" }}>
                        <div className="dm-note" style={{ margin: "4px 0" }}>
                          How did {e.date} go?
                        </div>
                        <DayReview
                          dateISO={e.date}
                          rating={e.rating}
                          felt={e.felt}
                          writing={e.writing}
                          mode={e.mode}
                          onRating={(v) => save(e.date, { rating: v })}
                          onFelt={(v) => save(e.date, { felt: v })}
                          onWriting={(m) => save(e.date, { writing: m })}
                        />
                        <div style={{ marginTop: 8 }}>
                          <button
                            type="button"
                            className="dm-btn outline"
                            onClick={() => setOpen(null)}
                          >
                            Close
                          </button>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!!entries.length && (
        <p className="dm-note mt-2">
          Tap a day's rating to add or change it, how you felt, and its writing time.
        </p>
      )}
    </div>
  );
}
