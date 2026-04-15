import { HttpError } from "../lib/httpError.js";

/** Maximum riddlemaster utterances (each question or guess counts as one). */
export const MAX_RIDDLEMASTER_MOVES = 20;

export type PlayerAnswer = "yes" | "no" | "sortOf" | "dontKnow";

export type GameOutcome =
  | { kind: "ai_won"; guessText: string }
  | { kind: "player_won_wrong_guess"; guessText: string }
  | { kind: "player_won_max_questions" };

export type GameState = {
  phase: "awaiting_answer" | "ended";
  pendingQuestionText: string | null;
  pendingIsGuess: boolean;
  completedHistory: { questionText: string; answer: PlayerAnswer }[];
  riddlemasterMovesEmitted: number;
  outcome: GameOutcome | null;
};

export type RiddlemasterOutput =
  | { kind: "question"; questionText: string }
  | { kind: "guess"; guessText: string };

export function createEmptyBaseState(): GameState {
  return {
    phase: "awaiting_answer",
    pendingQuestionText: null,
    pendingIsGuess: false,
    completedHistory: [],
    riddlemasterMovesEmitted: 0,
    outcome: null,
  };
}

export function normalizeQuestionText(questionText: string): string {
  return questionText.trim().toLowerCase().replace(/\s+/g, " ");
}

export function isDuplicateQuestion(
  normalizedQuestion: string,
  completedHistory: { questionText: string; answer: PlayerAnswer }[],
): boolean {
  return completedHistory.some(
    (entry) => normalizeQuestionText(entry.questionText) === normalizedQuestion,
  );
}

export function applyFirstRiddlemasterOutput(
  output: RiddlemasterOutput,
): GameState {
  if (output.kind !== "question") {
    throw new Error("First riddlemaster output must be a question");
  }
  return applyRiddlemasterOutput(createEmptyBaseState(), output);
}

export function applyRiddlemasterOutput(
  previousState: GameState,
  output: RiddlemasterOutput,
): GameState {
  const nextMoveNumber = previousState.riddlemasterMovesEmitted + 1;
  if (nextMoveNumber > MAX_RIDDLEMASTER_MOVES) {
    throw new Error("Invalid transition: would exceed max riddlemaster moves");
  }

  if (output.kind === "question") {
    const normalized = normalizeQuestionText(output.questionText);
    if (isDuplicateQuestion(normalized, previousState.completedHistory)) {
      throw new HttpError(500, "Duplicate question from riddlemaster");
    }
    return {
      ...previousState,
      phase: "awaiting_answer",
      pendingQuestionText: output.questionText,
      pendingIsGuess: false,
      riddlemasterMovesEmitted: nextMoveNumber,
      outcome: null,
    };
  }

  return {
    ...previousState,
    phase: "awaiting_answer",
    pendingQuestionText: output.guessText,
    pendingIsGuess: true,
    riddlemasterMovesEmitted: nextMoveNumber,
    outcome: null,
  };
}

export function appendCompletedAnswer(
  state: GameState,
  answer: PlayerAnswer,
): GameState {
  if (state.pendingQuestionText === null) {
    throw new Error("Cannot append answer: no pending question");
  }
  return {
    ...state,
    completedHistory: [
      ...state.completedHistory,
      { questionText: state.pendingQuestionText, answer },
    ],
    pendingQuestionText: null,
    pendingIsGuess: false,
  };
}

export function resolveGuessAfterPlayerAnswer(
  state: GameState,
  answer: PlayerAnswer,
): GameState {
  if (!state.pendingIsGuess || state.pendingQuestionText === null) {
    throw new Error("Cannot resolve guess: pending item is not a guess");
  }
  const guessText = state.pendingQuestionText;
  if (answer === "yes") {
    return {
      ...state,
      phase: "ended",
      pendingQuestionText: null,
      pendingIsGuess: false,
      outcome: { kind: "ai_won", guessText },
    };
  }
  return {
    ...state,
    phase: "ended",
    pendingQuestionText: null,
    pendingIsGuess: false,
    outcome: { kind: "player_won_wrong_guess", guessText },
  };
}

export function endGamePlayerWonMaxQuestions(state: GameState): GameState {
  return {
    ...state,
    phase: "ended",
    pendingQuestionText: null,
    pendingIsGuess: false,
    outcome: { kind: "player_won_max_questions" },
  };
}
