/** Mirrors the server JSON from buildPublicSnapshot (game.controller). */

export type PlayerAnswer = "yes" | "no" | "sortOf" | "dontKnow";

export type GameOutcome =
  | { kind: "ai_won"; guessText: string }
  | { kind: "player_won_wrong_guess"; guessText: string }
  | { kind: "player_won_max_questions" };

export type GameSnapshot = {
  phase: "awaiting_answer" | "ended";
  pendingQuestionText: string | null;
  pendingIsGuess: boolean;
  completedHistory: { questionText: string; answer: PlayerAnswer }[];
  riddlemasterMovesEmitted: number;
  outcome: GameOutcome | null;
};

export type GameErrorBody = {
  error: string;
};
