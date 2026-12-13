import { useState } from "react";
import { MODES, type Mode } from "@/lib/daymode/content";
import { ageFrom, sortedPeriods, usedCycleLength, type Settings } from "./logic";
import {
  store,
  downloadCSV,
  downloadICS,
  googleCalendarUrl,
  loadSample,
  clearSample,
  deleteAll,
  parseCSV,
} from "./storage";

function Field({
  label,
  children,
  note,
}: {
  label: string;
  children: React.ReactNode;
  note?: string;
}) {
  return (
    <div className="mb-3">
      <label className="dm-label mb-1 block">{label}</label>
      {children}
      {note && <p className="dm-note mt-1">{note}</p>}
    </div>
  );
}

const inputCls = "w-full rounded-lg border bg-white px-3 py-2 text-sm";
const btnOutline = "dm-btn outline text-sm";
const btnQuiet = "dm-quiet";

export function SetupTab({
  settings,
  setSettings,
  periods,
  setPeriods,
}: {
  settings: Settings;
  setSettings: (s: Settings) => void;
  periods: string[];
  setPeriods: (p: string[]) => void;
}) {
  const [newPeriod, setNewPeriod] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const age = ageFrom(settings.dob);
  const { len, fromLog } = usedCycleLength(sortedPeriods(periods), settings.usualLength);
  const appUrl = typeof window !== "undefined" ? window.location.origin : "";

  const addPeriod = () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(newPeriod)) return;
    setPeriods([...new Set([...periods, newPeriod])].sort());
    setNewPeriod("");
  };

  const onImport = async (file: File) => {
    const text = await file.text();
    const { entries, periods: p } = parseCSV(text);
    const existing = store.entries();
    const byDate = new Map(existing.map((e) => [e.date, e]));
    for (const e of entries) byDate.set(e.date, e);
    store.saveEntries([...byDate.values()].sort((a, b) => a.date.localeCompare(b.date)));
    setPeriods([...new Set([...periods, ...p])].sort());
    setImportMsg(`Imported ${entries.length} check-ins and ${p.length} period starts.`);
  };

  return (
    <div className="space-y-6">
      <div className="dm-card">
        <h2 className="dm-head text-2xl font-bold">About you</h2>
        <Field label="What should I call you?">
          <input
            type="text"
            className={inputCls}
            placeholder="Suz"
            value={settings.name ?? ""}
            onChange={(e) => setSettings({ ...settings, name: e.target.value })}
          />
        </Field>
        <Field label="Date of birth">
          <input
            type="date"
            className={inputCls}
            value={settings.dob ?? ""}
            onChange={(e) => setSettings({ ...settings, dob: e.target.value })}
          />
        </Field>
        {age !== null && (
          <p className="dm-note">
            You're {age}. Your age turns on life-stage notes at the top (from 40). The period log
            below does the real adjusting, by noticing when your cycles change.
          </p>
        )}
      </div>

      <div className="dm-card">
        <h2 className="dm-head text-2xl font-bold">Cycle</h2>
        <label className="mb-3 flex items-center gap-2">
          <input
            type="checkbox"
            checked={settings.cycleOn}
            onChange={(e) => setSettings({ ...settings, cycleOn: e.target.checked })}
          />
          <span>Include my cycle</span>
        </label>
        <Field
          label="Add a period start date"
          note='Add your last two or three if you know them; after that, the red "Period started" button at the top keeps the log going.'
        >
          <div className="flex gap-2">
            <input
              type="date"
              className={inputCls}
              value={newPeriod}
              onChange={(e) => setNewPeriod(e.target.value)}
            />
            <button type="button" onClick={addPeriod} className="dm-btn">
              Add
            </button>
          </div>
        </Field>
        {periods.length > 0 && (
          <table className="dm-table mb-3">
            <thead>
              <tr>
                <th>Started</th>
                <th>Cycle before it</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {[...periods]
                .sort((a, b) => b.localeCompare(a))
                .slice(0, 8)
                .map((p, i, arr) => {
                  const prev = arr[i + 1];
                  const lenBefore = prev
                    ? Math.round((+new Date(p + "T12:00") - +new Date(prev + "T12:00")) / 86400000)
                    : null;
                  return (
                    <tr key={p}>
                      <td>{p}</td>
                      <td>{lenBefore != null ? `${lenBefore} days` : "–"}</td>
                      <td className="text-right">
                        <button
                          type="button"
                          className={btnQuiet}
                          onClick={() => setPeriods(periods.filter((x) => x !== p))}
                          aria-label={`Remove ${p}`}
                        >
                          × Remove
                        </button>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        )}
        <Field label="Usual cycle length (days)">
          <input
            type="number"
            min={21}
            max={45}
            className={inputCls}
            value={settings.usualLength}
            onChange={(e) =>
              setSettings({ ...settings, usualLength: Number(e.target.value) || 28 })
            }
          />
        </Field>
        <p className="dm-note">
          {fromLog
            ? `Now using ${len} days, the average of your last cycles. This number is only a fallback.`
            : "Used until you've logged three period starts; then the app uses your real recent average and keeps updating it."}
        </p>
        <Field
          label="Luteal length (days from ovulation to your next period)"
          note="13 is the real-world average. If your premenstrual dip keeps arriving earlier than the app expects, try 12; later, try 14."
        >
          <input
            type="number"
            min={10}
            max={16}
            className={inputCls}
            value={settings.lutealLength || 13}
            onChange={(e) =>
              setSettings({ ...settings, lutealLength: Number(e.target.value) || 13 })
            }
          />
        </Field>
      </div>

      <div className="dm-card">
        <h2 className="dm-head text-2xl font-bold">Notion</h2>
        {(["Peak", "Steady", "Wind-down", "Restore"] as Mode[]).map((m) => (
          <Field key={m} label={`${m} view URL`}>
            <input
              type="url"
              placeholder="https://notion.so/…"
              className={inputCls}
              value={settings.notion[m]}
              onChange={(e) =>
                setSettings({ ...settings, notion: { ...settings.notion, [m]: e.target.value } })
              }
            />
          </Field>
        ))}
      </div>

      <div className="dm-card">
        <h2 className="dm-head text-2xl font-bold">Daily reminder</h2>
        <Field label="Check-in time">
          <input
            type="time"
            className={inputCls}
            value={settings.reminderTime}
            onChange={(e) => setSettings({ ...settings, reminderTime: e.target.value })}
          />
        </Field>
        <div className="flex flex-wrap gap-2">
          <a
            href={googleCalendarUrl(settings.reminderTime, appUrl)}
            target="_blank"
            rel="noreferrer"
            className={btnOutline}
          >
            Add to Google Calendar
          </a>
          <button
            type="button"
            onClick={() => downloadICS(settings.reminderTime, appUrl)}
            className={btnOutline}
          >
            Download for Apple Calendar
          </button>
        </div>
      </div>

      <div className="dm-card">
        <h2 className="dm-head text-2xl font-bold">Your data</h2>
        <p className="dm-note">
          Saved only in this browser on this device. Download a backup now and then.
        </p>
        <div className="flex flex-wrap gap-2 mt-3">
          <button type="button" onClick={downloadCSV} className={btnOutline}>
            Download history (CSV)
          </button>
          <label className={`${btnOutline} cursor-pointer`}>
            Import CSV
            <input
              type="file"
              accept=".csv"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void onImport(f);
              }}
            />
          </label>
          <button
            type="button"
            onClick={() => {
              loadSample();
              window.location.reload();
            }}
            className={btnOutline}
          >
            Load 6 weeks of sample data
          </button>
          <button
            type="button"
            onClick={() => {
              clearSample();
              window.location.reload();
            }}
            className={btnOutline}
          >
            Clear sample data
          </button>
          {confirmDelete ? (
            <span className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  deleteAll();
                  window.location.reload();
                }}
                className="dm-btn"
                style={{ background: "var(--red)" }}
              >
                Really delete everything
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="underline text-sm"
              >
                Cancel
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className={btnOutline}
              style={{ color: "var(--red)", borderColor: "var(--red)" }}
            >
              Delete all data
            </button>
          )}
        </div>
        {importMsg && <p className="dm-note mt-2">{importMsg}</p>}
        <p className="dm-note mt-2">
          Your data stays in this browser on this device. Download the CSV now and then — clearing
          browser data wipes it.
        </p>
      </div>
    </div>
  );
}
