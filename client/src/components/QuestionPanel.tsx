type QuestionPanelProps = {
  question: string;
  questionKey: string | number;
  /** When true, header copy reflects a final guess instead of a question. */
  isGuess?: boolean;
};

export function QuestionPanel({
  question,
  questionKey,
  isGuess = false,
}: QuestionPanelProps) {
  const header = isGuess ? "Riddlemaster guesses" : "Riddlemaster asks";

  return (
    <section
      aria-live="polite"
      aria-atomic="true"
      className="halftone-card w-full max-w-[65ch] rounded-sm border-4 border-black bg-card shadow-card"
    >
      <div className="border-pop-ink bg-primary text-primary-foreground font-display border-b-4 px-4 py-2 text-xs tracking-widest uppercase">
        {header}
      </div>
      <div className="p-6 sm:p-8">
        <p
          key={questionKey}
          className="text-card-foreground animate-question-enter font-sans text-2xl leading-snug font-bold tracking-tight sm:text-3xl"
        >
          {question}
        </p>
      </div>
    </section>
  );
}
