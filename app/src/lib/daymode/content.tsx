// ============================================================
// DAY MODE — editable content block (wording, colors, sources)
// ============================================================

export type Phase = "Menstrual" | "Follicular" | "Ovulatory" | "Early luteal" | "Late luteal";
export type Mode = "Peak" | "Steady" | "Wind-down" | "Restore";

export const PHASE_TEXT: Record<Phase, { hormones: string; adhd: string }> = {
  Menstrual: {
    hormones: "Estrogen and progesterone are at their lowest.",
    adhd: "The days around bleeding are the most consistently hard stretch in the research: focus, memory, mood and energy dip as estrogen bottoms out. It usually eases from about day 4.",
  },
  Follicular: {
    hormones: "Estrogen is rising.",
    adhd: "Usually the steadiest stretch for focus, mood and starting things. A good window for deep work, first drafts and hard decisions.",
  },
  Ovulatory: {
    hormones: "Estrogen peaks.",
    adhd: "Mood and social ease tend to be at their best, so it's a good window for pitches, calls and recording. If estrogen runs high, some women feel restless or wired, so watch for saying yes to too much.",
  },
  "Early luteal": {
    hormones: "Estrogen dips just after ovulation, then partly recovers; progesterone rises.",
    adhd: "The first couple of days after ovulation can bring a dip in focus and more distractibility. Better for execution, editing and checklists than for launching new things.",
  },
  "Late luteal": {
    hormones: "Estrogen and progesterone are falling.",
    adhd: "The days before your period are the most reported hard stretch for women with ADHD: scattered attention, irritability, rejection sensitivity and low energy. It's hormones, not you slipping. Plan lighter and protect your sleep.",
  },
};

export const PHASE_SOURCES: { label: string; url: string }[] = [
  {
    label: "ADHD and the menstrual cycle: theory and evidence (Hormones and Behavior, 2024)",
    url: "https://pubmed.ncbi.nlm.nih.gov/38039899/",
  },
  {
    label:
      "ADHD symptoms and mood across the menstrual cycle: pilot study (J. Attention Disorders, 2025)",
    url: "https://pubmed.ncbi.nlm.nih.gov/41451846/",
  },
  {
    label:
      "Menstrual cycle hormones and cognition in ADHD: narrative review (J. Clinical Medicine, 2025)",
    url: "https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12786913/",
  },
  {
    label: "Female ADHD and hormonal fluctuations: consensus review (Frontiers, 2025)",
    url: "https://pubmed.ncbi.nlm.nih.gov/40692967/",
  },
  {
    label: "Menstrual cycle effects on cognitive performance: meta-analysis (PLOS ONE, 2025)",
    url: "https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0318576",
  },
  {
    label:
      "Real-world cycle data from 600,000+ cycles, incl. luteal length (npj Digital Medicine, 2019)",
    url: "https://www.nature.com/articles/s41746-019-0152-7",
  },
];

export const LIFESTAGE_SOURCES: { label: string; url: string }[] = [
  {
    label: "Perimenopausal symptoms in women with and without ADHD (population cohort, 2025)",
    url: "https://pubmed.ncbi.nlm.nih.gov/40903825/",
  },
  {
    label: "Menstrual cycle changes approaching the final period: STRAW+10 criteria (2018 review)",
    url: "https://pubmed.ncbi.nlm.nih.gov/30401545/",
  },
  {
    label: "Perimenopause overview (Mayo Clinic)",
    url: "https://mayoclinic.org/diseases-conditions/perimenopause",
  },
];

// Each mode is a time of day (the Gallery personality).
export const MODES: Record<Mode, { color: string; tint: string; time: string; advice: string }> = {
  Peak: {
    color: "#C79232",
    tint: "#F7EDD8",
    time: "High noon",
    advice:
      "Your best brain is here. Write the hard thing first, then the calls, pitches and big asks.",
  },
  Steady: {
    color: "#1A9684",
    tint: "#DFF0EC",
    time: "Afternoon light",
    advice:
      "A good, ordinary day. Morning writing as usual, then work the business list. If focus is slow to arrive, a 20–30 minute walk or workout before your hardest block helps.",
  },
  "Wind-down": {
    color: "#C0604A",
    tint: "#F5E2DC",
    time: "Dusk",
    advice:
      "Lighter lift. Editing, admin and replies, with a walk or workout first if you can. Stop early on purpose.",
  },
  Restore: {
    color: "#4861AC",
    tint: "#E3E7F4",
    time: "Night",
    advice: "Rest is the work today. One small thing, then step away.",
  },
};

export const PHASE_TINT: Record<Phase, string> = {
  Menstrual: "#F3D9D7",
  Follicular: "#DCEFE6",
  Ovulatory: "#FBEFC9",
  "Early luteal": "#E3E6F5",
  "Late luteal": "#EDE0F0",
};

// Deeper phase colors, for the "Your body today" left border and chart accents.
export const PHASE_DEEP: Record<Phase, string> = {
  Menstrual: "#C98A86",
  Follicular: "#6FAF93",
  Ovulatory: "#D4A93F",
  "Early luteal": "#8A97CC",
  "Late luteal": "#A884B4",
};

export const PHASE_ABBR: Record<Phase, string> = {
  Menstrual: "M",
  Follicular: "F",
  Ovulatory: "O",
  "Early luteal": "EL",
  "Late luteal": "LL",
};

export const PERIOD_RED = "#C9332A";

// Writing lines (WLINES) — pick one per day so it doesn't flicker.
export const WLINES = {
  rest: [
    "Rest counts. Ideas keep composting while you're away.",
    "A day off the page is part of the practice.",
    "Refilling the well is writing work too.",
  ],
  restEasyMode: [
    "Your body asked for an easier day, and you listened. That's wisdom, not slacking.",
  ],
  little: [
    "A little is how books actually get written.",
    "You touched the work. That keeps it alive.",
    "Small pages add up to whole chapters.",
  ],
  some: [
    "That's real time with the work. Nice.",
    "Steady pages. That's the craft.",
    "You made progress you can build on.",
  ],
  stretch: [
    "A good stretch. The book is closer.",
    "That's a satisfying session. Savor it.",
    "Look at you, in the flow.",
  ],
  deep: [
    "Deep work. Remember what that felt like.",
    "A big writing day. Enjoy it.",
    "That's the good stuff. Well done.",
  ],
};

export const RATING_WORDS: Record<number, string> = {
  5: "Great",
  4: "Good",
  3: "OK",
  2: "Meh",
  1: "Rough",
};

export const WRITING_OPTIONS: { label: string; minutes: number }[] = [
  { label: "Rest day · 0", minutes: 0 },
  { label: "A little · 15", minutes: 15 },
  { label: "Some · 30–60m", minutes: 45 },
  { label: "A good stretch · 60–90m", minutes: 75 },
  { label: "Deep · 90m+", minutes: 100 },
];

export function writingLabel(minutes?: number | null): string {
  if (minutes === null) return "Skipped";
  if (minutes === undefined) return "–";
  if (minutes <= 0) return "Rest";
  if (minutes <= 15) return "A little";
  if (minutes <= 45) return "Some";
  if (minutes <= 75) return "Good stretch";
  return "Deep";
}

// Pick one kind line per day, deterministically from the date so it doesn't flicker.
export function kindLine(dateISO: string, minutes: number, mode?: Mode | null): string {
  let bucket: readonly string[];
  if (minutes <= 0) {
    bucket = mode === "Restore" || mode === "Wind-down" ? WLINES.restEasyMode : WLINES.rest;
  } else if (minutes <= 15) bucket = WLINES.little;
  else if (minutes <= 45) bucket = WLINES.some;
  else if (minutes <= 75) bucket = WLINES.stretch;
  else bucket = WLINES.deep;
  let h = 0;
  for (const c of dateISO) h = (h * 31 + c.charCodeAt(0)) % 100000;
  return bucket[h % bucket.length] ?? bucket[0]!;
}

// The wall-label "Medium" line: what the day is made of, built from the check-in.
export function mediumLine(e: {
  sleepHours: number;
  sleepQuality: number;
  drinks: number;
  energy: number;
  mood?: number | null | undefined;
  moved?: boolean | null | undefined;
  cycleDay?: number | null | undefined;
  phase?: Phase | null | undefined;
}): string {
  const sleepMap: Record<number, string> = {
    5: "under 6 hours",
    6.5: "6–7 hours",
    7.5: "7–8 hours",
    8.5: "8–9 hours",
    9.5: "9+ hours",
  };
  const sleep = sleepMap[e.sleepHours] ?? `${e.sleepHours} hours`;
  const q = ["", "awful", "poor", "OK", "good", "great"][e.sleepQuality] ?? "";
  const dr =
    e.drinks === 0
      ? "no drinks"
      : e.drinks >= 6
        ? "6+ drinks"
        : `${e.drinks} drink${e.drinks === 1 ? "" : "s"}`;
  const en =
    ["", "an empty tank", "low energy", "medium energy", "good energy", "buzzing energy"][
      e.energy
    ] ?? "";
  const md = e.mood
    ? ["", "a very low mood", "a low mood", "an OK mood", "a good mood", "a bright mood"][e.mood]
    : null;
  const parts = [`${sleep} of ${q} sleep`, dr, en, md].filter(Boolean);
  if (e.moved === true) parts.push("movement yesterday");
  if (e.cycleDay && e.phase) parts.push(`cycle day ${e.cycleDay}`);
  return parts.join(", ") + ".";
}

export const MOOD_LABELS = ["", "Very low", "Low", "OK", "Good", "Bright"];

// Personality: the greeting. Time-of-day greetings come up most.
export function partOfDay(h: number): "night" | "morning" | "afternoon" | "evening" {
  return h < 5 ? "night" : h < 12 ? "morning" : h < 17 ? "afternoon" : "evening";
}

const pickLine = (arr: readonly string[], key: string): string =>
  arr[[...key].reduce((a, c) => a + c.charCodeAt(0), 0) % arr.length]!;

export function greetingFor(name: string | undefined, dateStr: string): string {
  const h = new Date().getHours();
  const pod = partOfDay(h);
  const n = name ? `, ${name}` : "";
  const timed: Record<string, string[]> = {
    morning: ["Good morning", "Rise and make"],
    afternoon: ["Good afternoon", "Happy afternoon"],
    evening: ["Good evening", "Evening"],
    night: ["Hello, night owl", "Burning the midnight oil?"],
  };
  const any = ["There you are", "Pull up a chair", "Well, hello", "Good to see you"];
  const pool = [...timed[pod]!, ...timed[pod]!, ...any];
  return pickLine(pool, dateStr) + n + ".";
}

// The small grid "M" mark for the masthead.
export const GRID_M = (
  <svg viewBox="20 16 60 60" aria-hidden="true">
    <path
      d="M38 21V71M62 21V71M27 32H73M27 57H73"
      stroke="#1C1C1C"
      strokeWidth=".6"
      strokeLinecap="round"
      fill="none"
    />
    <path
      fillRule="evenodd"
      fill="#1C1C1C"
      d="M38 32H62V57H38Z M39.2 32.2H60.8L50 46.6Z M45.5 51.2V57H49.7Z M54.5 51.2V57H50.3Z"
    />
  </svg>
);
