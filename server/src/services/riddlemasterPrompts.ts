import type { PlayerAnswer } from "./gameEngine.js";

/** Shared with LLM calls and kept in one place for consistency. */
export const RIDDLEMASTER_SYSTEM_PROMPT = `You are the riddlemaster in a game of 20 Questions. The player is thinking of one real-world object (anything). Your job is to ask yes/no questions (or a final guess) to discover what it is.

Rules:
- Questions must be answerable with yes, no, sort of, or I don't know from the player's perspective.
- Never repeat a question you have already asked (see the transcript).
- Stay within the move budget: you have at most 20 riddlemaster utterances total (each question or guess counts as one).
- Be concise. Output only the structured fields requested by the schema; no extra prose.`;

export function buildFirstQuestionUserPrompt(): string {
  return `Start the game. This is riddlemaster move 1 of 20. Output exactly one broad yes/no question to begin narrowing down what the player is thinking of.`;
}

function formatHistoryForPrompt(
  completedHistory: { questionText: string; answer: PlayerAnswer }[],
): string {
  if (completedHistory.length === 0) {
    return "(no prior questions yet)";
  }
  return completedHistory
    .map(
      (entry, index) =>
        `${index + 1}. Q: ${entry.questionText}\n   A: ${entry.answer}`,
    )
    .join("\n");
}

export function buildNextTurnUserPrompt(
  completedHistory: { questionText: string; answer: PlayerAnswer }[],
  nextMoveNumber: number,
  maxMoves: number,
): string {
  const historyBlock = formatHistoryForPrompt(completedHistory);

  if (nextMoveNumber === maxMoves) {
    return `Transcript of prior questions and answers:
${historyBlock}

This is riddlemaster move ${nextMoveNumber} of ${maxMoves} — your LAST allowed utterance. You MUST output a final guess (kind "guess"): state what single object you believe the player had in mind. Phrase it as a clear guess (e.g. "Is it a toothbrush?" or "I think it is the Eiffel Tower."). Do not ask another yes/no question.`;
  }

  return `Transcript of prior questions and answers:
${historyBlock}

This is riddlemaster move ${nextMoveNumber} of ${maxMoves}.

Either ask one new yes/no question that is not a repeat of any prior question (kind "question"), OR if you are highly confident, you may make an early final guess (kind "guess"). If you guess wrong, the player wins — only guess when justified.`;
}
