import { env } from "../env.js";
import type { GameState, RiddlemasterOutput } from "./gameEngine.js";
import * as llmRiddlemaster from "./llmRiddlemaster.js";
import * as mockRiddlemaster from "./mockRiddlemaster.js";

export async function getFirstRiddlemasterOutput(): Promise<RiddlemasterOutput> {
  if (env.useMockRiddlemaster) {
    return mockRiddlemaster.getFirstOutput();
  }
  return llmRiddlemaster.requestFirstQuestion();
}

export async function getNextRiddlemasterOutput(
  stateAfterAnswer: GameState,
): Promise<RiddlemasterOutput> {
  if (env.useMockRiddlemaster) {
    return mockRiddlemaster.getNextOutput(stateAfterAnswer.completedHistory.length);
  }
  return llmRiddlemaster.requestNextTurn(
    stateAfterAnswer.completedHistory,
    stateAfterAnswer.riddlemasterMovesEmitted,
  );
}
