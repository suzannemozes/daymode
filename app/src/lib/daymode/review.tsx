import { RATING_WORDS, WRITING_OPTIONS, kindLine, type Mode } from "./content";

export function RatingButtons({
  value,
  onChange,
}: {
  value?: number | null | undefined;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {[5, 4, 3, 2, 1].map((v) => (
        <button
          key={v}
          type="button"
          onClick={() => onChange(v)}
          className={`dm-chip ${value === v ? "on" : ""}`}
        >
          {RATING_WORDS[v]}
        </button>
      ))}
    </div>
  );
}

export function WritingButtons({
  value,
  onChange,
  onForget,
}: {
  value?: number | null | undefined;
  onChange: (m: number) => void;
  onForget?: (() => void) | undefined;
}) {
  return (
    <div>
      <p className="font-medium">Any writing time?</p>
      <p className="dm-note mb-1.5">Every answer counts, rest included.</p>
      <div className="flex flex-wrap gap-2">
        {WRITING_OPTIONS.map((o) => (
          <button
            key={o.minutes}
            type="button"
            onClick={() => onChange(o.minutes)}
            className={`dm-chip ${value === o.minutes ? "on" : ""}`}
          >
            {o.label}
          </button>
        ))}
        {onForget && (
          <button
            type="button"
            onClick={onForget}
            className="dm-chip"
            style={{ fontStyle: "italic", color: "var(--muted)" }}
          >
            I don't remember
          </button>
        )}
      </div>
    </div>
  );
}

// Shared "day review" block: the work rating, how you felt, writing time and
// the kind line. `onForget` only appears on the writing-time buttons (the
// morning look-back and the missed-day log). The evening card has no onForget.
// "How did you feel?" is optional; logged-later days don't ask it at all.
export function DayReview({
  dateISO,
  rating,
  felt,
  writing,
  mode,
  onRating,
  onFelt,
  onWriting,
  onForget,
  askRating = true,
  askFelt = true,
}: {
  dateISO: string;
  rating?: number | null | undefined;
  felt?: number | null | undefined;
  writing?: number | null | undefined;
  mode?: Mode | null | undefined;
  onRating: (v: number) => void;
  onFelt?: (v: number) => void;
  onWriting: (m: number) => void;
  onForget?: () => void;
  askRating?: boolean;
  askFelt?: boolean;
}) {
  return (
    <div className="space-y-3">
      {askRating && (
        <div>
          <p className="mb-1.5 font-medium">Did the important work get done?</p>
          <RatingButtons value={rating} onChange={onRating} />
        </div>
      )}
      {askFelt && onFelt && (
        <div>
          <p className="mb-1.5 font-medium">How did you feel?</p>
          <RatingButtons value={felt} onChange={onFelt} />
        </div>
      )}
      <WritingButtons value={writing} onChange={onWriting} onForget={onForget} />
      {writing !== undefined && writing !== null && (
        <p className="dm-kind" key={writing}>
          {kindLine(dateISO, writing, mode)}
        </p>
      )}
    </div>
  );
}
