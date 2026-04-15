import { z } from "zod";

import type { RiddlemasterOutput } from "../services/gameEngine.js";

/** Structured output for the first riddlemaster move (must be a question). */
export const firstQuestionSchema = z.object({
  kind: z.literal("question"),
  questionText: z.string().min(1).max(2000),
});

/** Final mandatory guess (move 20 of 20). */
export const finalGuessSchema = z.object({
  kind: z.literal("guess"),
  guessText: z.string().min(1).max(2000),
});

/** Any middle turn: narrowing question or an early final guess. */
export const nextTurnSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("question"),
    questionText: z.string().min(1).max(2000),
  }),
  z.object({
    kind: z.literal("guess"),
    guessText: z.string().min(1).max(2000),
  }),
]);

export type FirstQuestionGenerated = z.infer<typeof firstQuestionSchema>;
export type FinalGuessGenerated = z.infer<typeof finalGuessSchema>;
export type NextTurnGenerated = z.infer<typeof nextTurnSchema>;

export function toRiddlemasterOutput(
  value: FirstQuestionGenerated | FinalGuessGenerated | NextTurnGenerated,
): RiddlemasterOutput {
  if (value.kind === "question") {
    return { kind: "question", questionText: value.questionText };
  }
  return { kind: "guess", guessText: value.guessText };
}
