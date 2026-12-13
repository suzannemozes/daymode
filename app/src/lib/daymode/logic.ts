// ============================================================
// DAY MODE — cycle math, mode rules and life-stage logic
// ============================================================
import type { Mode, Phase } from "./content";

export type Entry = {
  date: string; // YYYY-MM-DD
  sleepHours: number;
  sleepQuality: number; // 1–5
  drinks: number; // 0–6 (6 = 6+)
  energy: number; // 1–5
  mood?: number | undefined; // 1–5, asked but not scored
  lowMood?: boolean | undefined; // true when mood is 1, or two low-mood days in a row
  moved?: boolean | undefined;
  sex?: boolean | undefined; // yesterday — patterns only
  irl?: boolean | undefined; // time with people in person yesterday — patterns only
  plunge?: boolean | undefined; // cold plunge yesterday — patterns only
  felt?: number | null | undefined; // 1–5, how she felt — patterns only, not scored
  writing?: number | null | undefined; // minutes; null = skipped; undefined = not asked
  cycleDay?: number | null | undefined;
  phase?: Phase | null | undefined;
  score?: number | undefined;
  mode?: Mode | null | undefined;
  rating?: number | null | undefined;
  sample?: boolean | undefined;
  backfilled?: boolean | undefined; // logged later from a missed-day prompt
  forgotten?: boolean | undefined; // "I don't remember" — never brings the look-back back
};

export type Settings = {
  name?: string | undefined;
  dob?: string | undefined;
  cycleOn: boolean;
  usualLength: number;
  lutealLength: number; // days from ovulation to the next period (10–16, default 13)
  notion: { Peak: string; Steady: string; "Wind-down": string; Restore: string };
  reminderTime: string; // HH:MM
  skippedDays?: string[] | undefined; // dates the user chose not to backfill
};

export const DEFAULT_SETTINGS: Settings = {
  name: "",
  cycleOn: true,
  usualLength: 28,
  lutealLength: 13,
  notion: { Peak: "", Steady: "", "Wind-down": "", Restore: "" },
  reminderTime: "08:00",
};

// ---------- date helpers ----------
export function todayISO(): string {
  return isoOf(new Date());
}
export function isoOf(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function parseISO(s: string): Date {
  const [y = 2000, m = 1, d = 1] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}
export function addDays(s: string, n: number): string {
  const d = parseISO(s);
  d.setDate(d.getDate() + n);
  return isoOf(d);
}
export function daysBetween(a: string, b: string): number {
  return Math.round((parseISO(b).getTime() - parseISO(a).getTime()) / 86400000);
}
export function prettyDate(s: string): string {
  return parseISO(s).toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}
export function ageFrom(dob?: string): number | null {
  if (!dob) return null;
  const d = parseISO(dob);
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return age;
}

// ============================================================
// THE MODE RULES (edit here) — scoring and thresholds
// ============================================================
// Cycle-day adjustment to the day's score. The research's clearest signal is falling
// estradiol, so the caution windows are around bleeding (days 1–3), just after
// ovulation (2 days), and the last 3 days of the cycle.
export function cycleAdj(day: number, len: number, luteal = 13): number {
  const ov = len - luteal;
  if (day <= 3) return -1; // around bleeding
  if (day <= 5) return 0; // recovering
  if (day <= ov) return 1; // rising estrogen: the steadiest stretch
  if (day <= ov + 2) return -1; // post-ovulation dip
  if (day > len - 3) return -1; // premenstrual drop
  return 0; // mid-luteal
}

export function dayScore(
  e: { sleepHours: number; sleepQuality: number; drinks: number; energy: number },
  adj = 0,
): number {
  const sh = e.sleepHours >= 8 ? 2 : e.sleepHours >= 7 ? 1 : e.sleepHours >= 6 ? 0 : -2;
  const q = (v: number) => (v >= 5 ? 2 : v === 4 ? 1 : v === 3 ? 0 : v === 2 ? -1 : -2);
  const sq = q(e.sleepQuality);
  const en = q(e.energy);
  const dr = -Math.min(e.drinks, 5);
  return sh + sq + en + dr + adj;
}

// Mood isn't added to the score, but very low mood, or two low-mood days in a row, means Restore.
export function modeFor(
  score: number,
  energy: number,
  mood?: number | null | undefined,
  prevMood?: number | null | undefined,
): Mode {
  if (energy === 1 || mood === 1) return "Restore";
  if (mood != null && mood <= 2 && prevMood != null && prevMood <= 2) return "Restore";
  if (score >= 4) return "Peak";
  if (score >= 1) return "Steady";
  if (score >= -2) return "Wind-down";
  return "Restore";
}

// ---------- period log & cycle ----------
export function sortedPeriods(periods: string[]): string[] {
  return [...new Set(periods)].sort();
}

export function cycleLengths(periods: string[]): number[] {
  const p = sortedPeriods(periods);
  const out: number[] = [];
  for (let i = 1; i < p.length; i++) out.push(daysBetween(p[i - 1]!, p[i]!));
  return out;
}

export function usedCycleLength(
  periods: string[],
  usualLength: number,
): { len: number; fromLog: boolean } {
  const valid = cycleLengths(periods)
    .filter((l) => l >= 15 && l <= 90)
    .slice(-3);
  if (valid.length >= 2) {
    const avg = valid.reduce((a, b) => a + b, 0) / valid.length;
    return { len: Math.min(45, Math.max(21, Math.round(avg))), fromLog: true };
  }
  return { len: Math.min(45, Math.max(21, usualLength || 28)), fromLog: false };
}

// Luteal length: real-world average is about 12–13 days, so default 13.
// Ovulation day = cycle length − luteal length.
export function lutealOf(s: Settings): number {
  return Math.max(10, Math.min(16, Number(s.lutealLength) || 13));
}

export function phaseForDay(day: number, len: number, luteal = 13): Phase {
  const ov = len - luteal;
  if (day <= 5) return "Menstrual";
  if (day <= ov - 2) return "Follicular";
  if (day <= ov) return "Ovulatory";
  if (day <= len - 5) return "Early luteal";
  return "Late luteal";
}

export type CycleInfo = {
  onLog: boolean; // tracking on AND at least one period logged
  cycleDay: number;
  len: number;
  fromLog: boolean;
  phase: Phase | null;
  adj: number; // cycle-day score adjustment for today
  overdue: boolean;
  periodDay: number | null;
  menopause: boolean;
  lifeNotes: string[];
  periSignal: boolean; // early or late perimenopause signal on
};

export function cycleInfo(dateISO: string, periods: string[], settings: Settings): CycleInfo {
  const p = sortedPeriods(periods);
  const age = ageFrom(settings.dob);
  const notes: string[] = [];
  let menopause = false;
  let periSignal = false;

  if (p.length) {
    const last = p[p.length - 1]!;
    const since = daysBetween(last, dateISO);
    const lens = cycleLengths(p);
    if (since >= 365) {
      menopause = true;
      notes.push(
        "It's been 12 months or more since your last logged period, which is how menopause is defined. Phases no longer apply, so the app leaves them out. Log a period if one comes.",
      );
    } else if (since >= 60 || lens.slice(-3).some((l) => l >= 60)) {
      periSignal = true;
      notes.push(
        "You've had a stretch of 60+ days between periods. Doctors use that as the marker of late perimenopause. Phase guesses are rough now; worth raising with your doctor.",
      );
    } else {
      const last4 = lens.slice(-4);
      let pairs = 0;
      for (let i = 1; i < last4.length; i++) if (Math.abs(last4[i]! - last4[i - 1]!) >= 7) pairs++;
      if (pairs >= 2) {
        periSignal = true;
        notes.push(
          "Your recent cycles differ from each other by 7+ days. That's the standard marker of early perimenopause, so treat the phase as a rougher guess, and mention it to your doctor.",
        );
      }
    }
    if (age !== null && age >= 40 && !menopause) {
      notes.push(
        "In your 40s, estrogen swings more widely before it declines. Many women with ADHD find symptoms get harder in perimenopause, and it may start earlier for women with ADHD than for others.",
      );
    }
  } else if (age !== null && age >= 40) {
    notes.push(
      "In your 40s, estrogen swings more widely before it declines. Many women with ADHD find symptoms get harder in perimenopause, and it may start earlier for women with ADHD than for others.",
    );
  }

  if (!settings.cycleOn || !p.length) {
    return {
      onLog: false,
      cycleDay: 0,
      len: 0,
      fromLog: false,
      phase: null,
      adj: 0,
      overdue: false,
      periodDay: null,
      menopause,
      lifeNotes: notes,
      periSignal,
    };
  }

  const last = p[p.length - 1]!;
  const { len, fromLog } = usedCycleLength(p, settings.usualLength);
  const cycleDay = daysBetween(last, dateISO) + 1;
  const overdue = !menopause && cycleDay > len + 6;
  const phase = menopause || overdue ? null : phaseForDay(cycleDay, len, lutealOf(settings));
  const periodDay = cycleDay <= 5 ? cycleDay : null;
  return {
    onLog: true,
    cycleDay,
    len,
    fromLog,
    phase,
    adj: phase ? cycleAdj(cycleDay, len, lutealOf(settings)) : 0,
    overdue,
    periodDay,
    menopause,
    lifeNotes: notes,
    periSignal,
  };
}

// Recalculate one saved entry's cycle day and phase against the current period
// log. Used when a period start is added or removed: score and mode stay as
// they were, only cycle day and phase update.
export function cycleForDate(
  dateISO: string,
  periods: string[],
  settings: Settings,
): { cycleDay: number | null; phase: Phase | null } {
  const upto = sortedPeriods(periods).filter((p) => p <= dateISO);
  const c = cycleInfo(dateISO, upto, settings);
  return { cycleDay: c.onLog ? c.cycleDay : null, phase: c.phase };
}

// ---------- missed days ----------
// A missed day = a date in the last 7 (before today), after the first-ever
// check-in, with no entry at all, and not in the saved skippedDays list.
export function missedDays(
  entries: Entry[],
  skipped: string[] | undefined,
  today: string,
): string[] {
  if (!entries.length) return [];
  const first = entries.map((e) => e.date).sort()[0]!;
  const have = new Set(entries.map((e) => e.date));
  const skip = new Set(skipped ?? []);
  const out: string[] = [];
  for (let k = 7; k >= 1; k--) {
    const ds = addDays(today, -k);
    if (ds > first && !have.has(ds) && !skip.has(ds)) out.push(ds);
  }
  return out;
}

// ---------- two-week look-ahead ----------
export type LookDay = {
  date: string;
  phase: Phase | null;
  isNextPeriod: boolean;
  tone: "strong" | "lighter" | "steady";
};

export function lookAhead(
  entries: Entry[],
  info: CycleInfo,
  periods: string[],
  settings: Settings,
  from: string,
): { days: LookDay[]; ownPattern: boolean } | null {
  if (!info.onLog || info.menopause || info.overdue) return null;
  const sp = sortedPeriods(periods);
  const last = sp[sp.length - 1]!;
  const { len } = usedCycleLength(sp, settings.usualLength);

  // own pattern? at least 3 phases each with 3+ rated days
  const byPhase = new Map<string, number[]>();
  for (const e of entries) {
    if (e.rating && e.phase) {
      const arr = byPhase.get(e.phase) ?? [];
      arr.push(e.rating);
      byPhase.set(e.phase, arr);
    }
  }
  const qualified = [...byPhase.values()].filter((a) => a.length >= 3);
  const ownPattern = qualified.length >= 3;
  const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;

  const days: LookDay[] = [];
  for (let i = 0; i < 14; i++) {
    const date = addDays(from, i);
    const cycleDay = daysBetween(last, date) + 1;
    const dayInCycle = ((cycleDay - 1) % len) + 1;
    const phase = phaseForDay(dayInCycle, len, lutealOf(settings));
    const isNextPeriod = daysBetween(last, date) === len;
    let tone: LookDay["tone"] = "steady";
    if (ownPattern) {
      const a = avg(byPhase.get(phase) ?? []);
      if (a >= 3.8) tone = "strong";
      else if (a <= 2.8) tone = "lighter";
    } else {
      const a = cycleAdj(dayInCycle, len, lutealOf(settings));
      if (a > 0) tone = "strong";
      else if (a < 0) tone = "lighter";
    }
    days.push({ date, phase, isNextPeriod, tone });
  }
  return { days, ownPattern };
}

// ---------- sample data (6 weeks, matches the prototype's generator) ----------
export function makeSampleData(): { entries: Entry[]; periods: string[] } {
  const entries: Entry[] = [];
  const periods: string[] = [];
  const N = 42;
  const start = addDays(todayISO(), -N);
  // Two logged period starts, 28 days apart, so the low-mood pattern card can appear.
  // dayN below counts from the first of these, so the dips land in each window.
  periods.push(addDays(start, 0), addDays(start, 28));
  const firstStart = parseISO(periods[0]!);
  let seed = 7;
  const rnd = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  for (let i = 0; i < N; i++) {
    const date = addDays(start, i);
    const dayN = Math.floor(daysBetween(isoOf(firstStart), date)) + 1;
    const phase =
      dayN <= 5
        ? "Menstrual"
        : dayN < 13
          ? "Follicular"
          : dayN <= 15
            ? "Ovulatory"
            : dayN <= 23
              ? "Early luteal"
              : "Late luteal";
    const d = parseISO(date);
    const weekend = d.getDay() === 6 || d.getDay() === 0;
    const r = rnd();
    const drinks = weekend
      ? r < 0.3
        ? 0
        : r < 0.6
          ? 2
          : r < 0.85
            ? 3
            : 4
      : r < 0.75
        ? 0
        : r < 0.92
          ? 1
          : 2;
    const sleepHours = drinks >= 3 ? 6.5 : [7.5, 8.5, 8.5, 9.5, 7.5][Math.floor(rnd() * 5)]!;
    const sleepQuality = Math.max(
      1,
      Math.min(
        5,
        (drinks >= 2 ? 2 : 4) + (rnd() < 0.5 ? 0 : 1) - (phase === "Late luteal" ? 1 : 0),
      ),
    );
    const energy = Math.max(
      1,
      Math.min(
        5,
        sleepQuality +
          (phase === "Follicular" || phase === "Ovulatory" ? 1 : 0) -
          (rnd() < 0.3 ? 1 : 0),
      ),
    );
    const moved = rnd() < (drinks >= 2 ? 0.3 : 0.65);
    // Mood dips 5 days before through 2 days after each logged period, so the
    // two-cycle pattern card can appear.
    const nearPeriod = periods.some((p) => {
      const before = daysBetween(date, p);
      const after = daysBetween(p, date);
      return before <= 5 && after <= 2;
    });
    const mood = Math.max(
      1,
      Math.min(
        5,
        4 -
          (nearPeriod ? 2 : 0) -
          (drinks >= 3 ? 1 : 0) +
          (rnd() < 0.3 ? 1 : 0) -
          (rnd() < 0.15 ? 1 : 0),
      ),
    );
    const score = dayScore({ sleepHours, sleepQuality, drinks, energy }, cycleAdj(dayN, 28, 13));
    const prevMood = entries[entries.length - 1]?.mood;
    const mode = modeFor(score, energy, mood, prevMood);
    const base =
      { Peak: 75, Steady: 45, "Wind-down": 15, Restore: 0 }[mode]! +
      (moved ? 15 : 0) +
      (rnd() < 0.3 ? -30 : 0);
    const writing =
      i < N - 1
        ? [0, 15, 45, 75, 100].reduce(
            (b, v) => (Math.abs(v - base) < Math.abs(b - base) ? v : b),
            0,
          )
        : undefined;
    const rating =
      i === N - 1
        ? null
        : Math.max(
            1,
            Math.min(5, Math.round(3 + score / 3.5 + (moved ? 0.4 : -0.2) + (rnd() - 0.5))),
          );
    const felt =
      rating === null ? undefined : Math.max(1, Math.min(5, rating + (rnd() < 0.35 ? -1 : 0)));
    entries.push({
      date,
      sleepHours,
      sleepQuality,
      drinks,
      energy,
      mood,
      moved,
      sex: rnd() < 0.3,
      irl: rnd() < 0.55,
      plunge: rnd() < 0.25,
      felt,
      writing,
      cycleDay: dayN,
      phase,
      score,
      mode,
      rating,
      sample: true,
    });
  }
  return { entries, periods };
}

// ---------- low mood clustering around the period, two cycles running ----------
export function lowMoodPattern(entries: Entry[], periods: string[]): boolean {
  const starts = sortedPeriods(periods);
  if (starts.length < 3) return false;
  const flagged = starts.slice(-2).map((next) => {
    const win = entries.filter(
      (e) => e.mood != null && daysBetween(e.date, next) <= 5 && daysBetween(next, e.date) <= 2,
    );
    return win.filter((e) => (e.mood ?? 5) <= 2).length >= 2;
  });
  return flagged.every(Boolean);
}
