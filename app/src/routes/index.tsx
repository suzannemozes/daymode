import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  PERIOD_RED,
  MODES,
  GRID_M,
  greetingFor,
  partOfDay,
  type Mode,
} from "@/lib/daymode/content";
import {
  cycleForDate,
  cycleInfo,
  prettyDate,
  todayISO,
  type Entry,
  type Settings,
} from "@/lib/daymode/logic";
import { store } from "@/lib/daymode/storage";
import { TodayTab } from "@/lib/daymode/TodayTab";
import { HistoryTab } from "@/lib/daymode/HistoryTab";
import { PatternsTab } from "@/lib/daymode/PatternsTab";
import { SetupTab } from "@/lib/daymode/SetupTab";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Day Mode — your private daily check-in" },
      {
        name: "description",
        content:
          "A private daily check-in that names your day's mode — Peak, Steady, Wind-down or Restore — from sleep, drinks, energy and your cycle.",
      },
      { property: "og:title", content: "Day Mode — your private daily check-in" },
      {
        property: "og:description",
        content:
          "Sleep, drinks, energy and cycle-aware daily modes, with gentle writing tracking and patterns.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const TABS = ["Today", "History", "Patterns", "Setup"] as const;
type Tab = (typeof TABS)[number];

function Index() {
  const [tab, setTab] = useState<Tab>("Today");
  const [entries, setEntriesState] = useState<Entry[]>([]);
  const [periods, setPeriodsState] = useState<string[]>([]);
  const [settings, setSettingsState] = useState<Settings | null>(null);

  useEffect(() => {
    setEntriesState(store.entries());
    setPeriodsState(store.periods());
    setSettingsState(store.settings());
  }, []);

  const today = todayISO();
  const todaysMode = entries.find((e) => e.date === today)?.mode ?? null;

  // Wall color + mode color follow the time of day and today's mode.
  useEffect(() => {
    const pod = partOfDay(new Date().getHours());
    document.body.classList.remove("dm-morning", "dm-evening");
    if (pod === "morning") document.body.classList.add("dm-morning");
    else if (pod === "evening" || pod === "night") document.body.classList.add("dm-evening");
    const M = todaysMode ? MODES[todaysMode] : null;
    document.documentElement.style.setProperty("--mode", M ? M.color : "#8A5A2B");
    document.documentElement.style.setProperty("--mode-tint", M ? M.tint : "#F4F2EE");
  }, [todaysMode]);

  if (!settings) return <div className="min-h-screen" style={{ background: "var(--wall)" }} />;

  const setEntries = (e: Entry[]) => {
    setEntriesState(e);
    store.saveEntries(e);
  };
  // Adding or removing a period start changes the cycle day and phase of every
  // saved day from that date on. Score and mode stay exactly as they were.
  const setPeriods = (p: string[]) => {
    setPeriodsState(p);
    store.savePeriods(p);
    const changed = [
      ...p.filter((x) => !periods.includes(x)),
      ...periods.filter((x) => !p.includes(x)),
    ].sort();
    if (!changed.length) return;
    const from = changed[0]!;
    const updated = store
      .entries()
      .map((e) => (e.date >= from ? { ...e, ...cycleForDate(e.date, p, settings) } : e));
    setEntriesState(updated);
    store.saveEntries(updated);
  };
  const setSettings = (s: Settings) => {
    setSettingsState(s);
    store.saveSettings(s);
  };

  const info = cycleInfo(today, periods, settings);
  const periodLoggedToday = periods.includes(today);

  return (
    <div
      className="mx-auto min-h-screen px-4 pb-24 pt-8 sm:px-6 sm:pt-10"
      style={{ maxWidth: 720, background: "var(--wall)" }}
    >
      <header className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div style={{ width: 40, height: 40, marginLeft: -6, flexShrink: 0 }}>{GRID_M}</div>
          <h1
            className="dm-head text-4xl font-black"
            style={{ letterSpacing: "-.01em", margin: 0 }}
          >
            Day Mode<span style={{ color: "var(--mode)", transition: "color .6s" }}>.</span>
          </h1>
        </div>
        {settings.cycleOn && (
          <button
            type="button"
            onClick={() =>
              setPeriods(
                periodLoggedToday ? periods.filter((p) => p !== today) : [...periods, today].sort(),
              )
            }
            className="dm-btn shrink-0"
            style={
              periodLoggedToday
                ? {
                    background: "#fff",
                    color: PERIOD_RED,
                    border: `1.5px solid ${PERIOD_RED}`,
                    padding: "8px 14px",
                    lineHeight: 1.3,
                    whiteSpace: "nowrap",
                  }
                : { background: PERIOD_RED, padding: "10px 16px", whiteSpace: "nowrap" }
            }
            title={periodLoggedToday ? "Tap to undo" : undefined}
          >
            {periodLoggedToday ? (
              <>
                Logged ✓<br />
                <span style={{ fontSize: ".62rem", opacity: 0.8 }}>Tap to undo</span>
              </>
            ) : (
              "Period started"
            )}
          </button>
        )}
      </header>

      <div className="dm-settle">
        <p className="dm-label mt-7">
          {new Date().toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}
        </p>
        <p
          className="dm-head mt-1"
          style={{ fontSize: "2.4rem", lineHeight: 1.15, fontWeight: 500, margin: "28px 0 4px" }}
        >
          {greetingFor(settings.name, today)}
        </p>
        <p className="dm-note" style={{ fontStyle: "italic" }}>
          {todaysMode ? (
            <>
              Today is a <em style={{ color: "var(--mode)", fontStyle: "italic" }}>{todaysMode}</em>{" "}
              day.
            </>
          ) : (
            "Let's see what kind of day this is."
          )}
        </p>
      </div>

      <nav className="dm-tabs mt-7">
        {TABS.map((t, i) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`dm-tab ${tab === t ? "on" : ""}`}
          >
            <span className="no">{String(i + 1).padStart(2, "0")}</span>
            {t}
          </button>
        ))}
      </nav>

      <div className="mt-6">
        {tab === "Today" && (
          <TodayTab
            entries={entries}
            periods={periods}
            settings={settings}
            setEntries={setEntries}
            setSettings={setSettings}
          />
        )}
        {tab === "History" && <HistoryTab entries={entries} setEntries={setEntries} />}
        {tab === "Patterns" && (
          <PatternsTab entries={entries} periods={periods} settings={settings} />
        )}
        {tab === "Setup" && (
          <SetupTab
            settings={settings}
            setSettings={setSettings}
            periods={periods}
            setPeriods={setPeriods}
          />
        )}
      </div>

      <footer className="mt-10 text-center dm-note">
        All data stays in this browser.{" "}
        <Link to="/" className="underline">
          Day Mode
        </Link>{" "}
        is a reminder tool, not medical advice.
      </footer>
    </div>
  );
}
