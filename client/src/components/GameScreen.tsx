import { AnswerBar } from "./AnswerBar";
import { QuestionPanel } from "./QuestionPanel";
import { useGameSession } from "../hooks/useGameSession";
import type { AnswerKind } from "../types/answer";
import type { GameOutcome } from "../types/gameSnapshot";

const GAME_TITLE = "Twenty questions";
const IDLE_SUBTITLE =
  "Think of something — the riddlemaster will try to guess it in twenty yes-or-no questions.";

function outcomeMessage(outcome: GameOutcome): string {
  switch (outcome.kind) {
    case "ai_won":
      return `The riddlemaster guessed it: “${outcome.guessText}”`;
    case "player_won_wrong_guess":
      return `That guess was wrong — you win! (The guess was “${outcome.guessText}”.)`;
    case "player_won_max_questions":
      return "Twenty questions are up without a winning guess — you win!";
    default: {
      const _exhaustive: never = outcome;
      return _exhaustive;
    }
  }
}

export function GameScreen() {
  const { gameQuery, startMutation, answerMutation, submitAnswer } =
    useGameSession();
  const snapshot = gameQuery.data;

  const isIdle = snapshot === undefined;
  const isAwaiting = snapshot?.phase === "awaiting_answer";
  const isEnded = snapshot?.phase === "ended";

  const handleStartOrReplay = () => {
    startMutation.mutate();
  };

  const handleAnswer = (kind: AnswerKind) => {
    if (!isAwaiting) return;
    submitAnswer(kind);
  };

  const busy = startMutation.isPending || answerMutation.isPending;
  const mutationError = startMutation.error ?? answerMutation.error;
  const errorMessage =
    mutationError instanceof Error ? mutationError.message : null;

  const moves = snapshot?.riddlemasterMovesEmitted ?? 0;
  const progressPct = Math.min(100, (moves / 20) * 100);
  const moveLabel = snapshot?.pendingIsGuess ? "Guess" : "Question";
  const questionText =
    snapshot?.pendingQuestionText?.trim() ||
    (busy ? "Thinking…" : "Waiting for the riddlemaster…");
  const questionKey = `${moves}-${snapshot?.pendingQuestionText ?? ""}-${snapshot?.pendingIsGuess ?? false}`;

  const showBoard = isAwaiting || isEnded;
  const showAnswers = isAwaiting && !busy;

  return (
    <div className="pop-bg flex min-h-dvh flex-col px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6">
      <header className="flex shrink-0 flex-col items-center gap-2 pb-6 text-center sm:pb-8">
        <h1 className="font-display text-foreground text-2xl leading-none tracking-tight uppercase drop-shadow-[3px_3px_0_#000] sm:text-4xl">
          {GAME_TITLE}
        </h1>
        {isIdle ? (
          <p className="text-pop-ink max-w-md border-4 border-black bg-muted px-4 py-3 text-sm leading-relaxed font-semibold shadow-pop sm:text-base">
            {IDLE_SUBTITLE}
          </p>
        ) : isEnded ? (
          <p className="font-display text-pop-ink text-sm tracking-wide uppercase">
            Game over
          </p>
        ) : (
          <p className="font-display text-pop-ink text-sm tracking-wide uppercase">
            <span className="tabular-nums">{moveLabel}</span>{" "}
            <span className="tabular-nums">{moves}</span>
            <span className="tabular-nums"> / 20</span>
          </p>
        )}
      </header>

      {errorMessage ? (
        <div
          className="text-pop-ink mx-auto mb-4 max-w-[65ch] border-4 border-black bg-pop-orange px-4 py-3 text-sm font-semibold shadow-pop"
          role="alert"
        >
          {errorMessage}
        </div>
      ) : null}

      {showBoard && isAwaiting ? (
        <div className="mx-auto mb-6 w-full max-w-[65ch]">
          <div
            className="border-pop-ink bg-pop-lime h-5 overflow-hidden border-4 shadow-pop"
            role="progressbar"
            aria-valuenow={moves}
            aria-valuemin={0}
            aria-valuemax={20}
            aria-label={`${moveLabel} ${moves} of 20`}
          >
            <div
              className="bg-primary h-full border-r-4 border-black transition-[width] duration-300 ease-out"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      ) : null}

      <main className="flex flex-1 flex-col items-center justify-center gap-10 sm:gap-12">
        {isIdle ? (
          <button
            type="button"
            onClick={handleStartOrReplay}
            disabled={busy}
            className="font-display bg-primary text-primary-foreground border-pop-ink focus-visible:ring-pop-ink min-h-11 min-w-[44px] border-4 px-10 py-4 text-lg tracking-wide uppercase shadow-pop transition-[transform,box-shadow] focus-visible:ring-4 focus-visible:ring-offset-4 focus-visible:ring-offset-background focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 motion-safe:active:translate-x-1 motion-safe:active:translate-y-1 motion-safe:active:shadow-pop-pressed"
          >
            {busy ? "Starting…" : "Start game"}
          </button>
        ) : null}

        {isAwaiting ? (
          <>
            <QuestionPanel
              question={questionText}
              questionKey={questionKey}
              isGuess={snapshot?.pendingIsGuess ?? false}
            />
            <AnswerBar onAnswer={handleAnswer} disabled={!showAnswers} />
          </>
        ) : null}

        {isEnded && snapshot?.outcome ? (
          <section
            aria-live="polite"
            className="halftone-card w-full max-w-[65ch] rounded-sm border-4 border-black bg-card px-6 py-8 text-center shadow-card sm:px-10"
          >
            <p className="text-card-foreground font-sans text-xl leading-snug font-bold tracking-tight sm:text-2xl">
              {outcomeMessage(snapshot.outcome)}
            </p>
            <button
              type="button"
              onClick={handleStartOrReplay}
              disabled={busy}
              className="font-display bg-primary text-primary-foreground border-pop-ink focus-visible:ring-pop-ink mt-8 min-h-11 min-w-[44px] border-4 px-8 py-3 text-base tracking-wide uppercase shadow-pop transition-[transform,box-shadow] focus-visible:ring-4 focus-visible:ring-offset-4 focus-visible:ring-offset-background focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 motion-safe:active:translate-x-1 motion-safe:active:translate-y-1 motion-safe:active:shadow-pop-pressed"
            >
              {busy ? "Starting…" : "Play again"}
            </button>
          </section>
        ) : null}
      </main>
    </div>
  );
}
