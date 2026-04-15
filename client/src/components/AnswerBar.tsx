import type { AnswerKind } from "../types/answer";

type AnswerBarProps = {
  onAnswer: (kind: AnswerKind) => void;
  disabled?: boolean;
};

const ANSWERS: { kind: AnswerKind; label: string; fill: string }[] = [
  { kind: "yes", label: "Yes", fill: "bg-pop-cyan text-pop-ink" },
  { kind: "no", label: "No", fill: "bg-pop-lime text-pop-ink" },
  { kind: "sortOf", label: "Sort of", fill: "bg-pop-magenta text-pop-ink" },
  { kind: "dontKnow", label: "I don't know", fill: "bg-pop-orange text-pop-ink" },
];

const stickerButton =
  "border-pop-ink focus-visible:ring-pop-ink min-h-11 min-w-[44px] rounded-sm border-4 px-3 py-3 text-sm font-bold tracking-tight shadow-pop transition-[transform,box-shadow] focus-visible:ring-4 focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 motion-safe:active:translate-x-[3px] motion-safe:active:translate-y-[3px] motion-safe:active:shadow-pop-pressed sm:min-h-12 sm:px-4 sm:text-base";

export function AnswerBar({ onAnswer, disabled }: AnswerBarProps) {
  return (
    <div
      className="grid w-full max-w-2xl grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-4"
      role="group"
      aria-label="Answer choices"
    >
      {ANSWERS.map(({ kind, label, fill }) => (
        <button
          key={kind}
          type="button"
          disabled={disabled}
          onClick={() => onAnswer(kind)}
          className={`${fill} ${stickerButton} font-sans`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
