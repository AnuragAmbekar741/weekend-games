import type { RiddlemasterOutput } from "./gameEngine.js";

/**
 * Deterministic canned questions + one final guess (no LLM).
 * After 19 answers in history, the next output is a guess (20th riddlemaster move).
 */
const QUESTION_BANK: readonly string[] = [
  "Is it a living thing?",
  "Is it a mammal?",
  "Is it bigger than a dog?",
  "Is it commonly kept as a pet?",
  "Does it have a backbone?",
  "Is it a primate?",
  "Does it live in the wild?",
  "Is it native to Africa?",
  "Is it a carnivore?",
  "Is it a big cat?",
  "Could you hold it in one hand?",
  "Is it made of metal?",
  "Is it a tool?",
  "Is it a natural object?",
  "Is it a mineral?",
  "Is it a food?",
  "Is it a plant?",
  "Is it a human-made object?",
  "Is it a vehicle?",
];

export function getFirstOutput(): RiddlemasterOutput {
  return { kind: "question", questionText: QUESTION_BANK[0] };
}

/**
 * @param completedHistoryLength — number of Q/A pairs already recorded after the latest answer.
 */
export function getNextOutput(completedHistoryLength: number): RiddlemasterOutput {
  if (completedHistoryLength < QUESTION_BANK.length) {
    return {
      kind: "question",
      questionText: QUESTION_BANK[completedHistoryLength],
    };
  }
  return { kind: "guess", guessText: "Is it a cat?" };
}
