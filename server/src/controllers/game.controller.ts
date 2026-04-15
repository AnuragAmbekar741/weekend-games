import type { Request, Response } from "express";

import { asyncHandler } from "../lib/asyncHandler.js";
import { HttpError } from "../lib/httpError.js";
import type { AnswerBody } from "../schemas/answer.schema.js";
import {
  MAX_RIDDLEMASTER_MOVES,
  appendCompletedAnswer,
  applyFirstRiddlemasterOutput,
  applyRiddlemasterOutput,
  endGamePlayerWonMaxQuestions,
  resolveGuessAfterPlayerAnswer,
  type GameState,
} from "../services/gameEngine.js";
import * as riddlemasterFacade from "../services/riddlemasterFacade.js";
import {
  getGameStateOrThrow,
  replaceGameState,
  resetGameState,
} from "../services/gameState.js";

function buildPublicSnapshot(state: GameState) {
  return {
    phase: state.phase,
    pendingQuestionText: state.pendingQuestionText,
    pendingIsGuess: state.pendingIsGuess,
    completedHistory: state.completedHistory,
    riddlemasterMovesEmitted: state.riddlemasterMovesEmitted,
    outcome: state.outcome,
  };
}

export const startGame = asyncHandler(async (_req: Request, res: Response) => {
  resetGameState();
  const firstOutput = await riddlemasterFacade.getFirstRiddlemasterOutput();
  const initialState = applyFirstRiddlemasterOutput(firstOutput);
  replaceGameState(initialState);
  res.status(200).json(buildPublicSnapshot(initialState));
});

export const submitAnswer = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body as AnswerBody;
  const currentState = getGameStateOrThrow();

  if (currentState.phase !== "awaiting_answer") {
    throw new HttpError(409, "Game is not awaiting an answer");
  }

  if (currentState.pendingIsGuess) {
    const resolvedState = resolveGuessAfterPlayerAnswer(currentState, body.answer);
    replaceGameState(resolvedState);
    res.status(200).json(buildPublicSnapshot(resolvedState));
    return;
  }

  const stateAfterAnswer = appendCompletedAnswer(currentState, body.answer);

  if (stateAfterAnswer.riddlemasterMovesEmitted >= MAX_RIDDLEMASTER_MOVES) {
    const endedState = endGamePlayerWonMaxQuestions(stateAfterAnswer);
    replaceGameState(endedState);
    res.status(200).json(buildPublicSnapshot(endedState));
    return;
  }

  const nextOutput = await riddlemasterFacade.getNextRiddlemasterOutput(
    stateAfterAnswer,
  );
  const stateAfterRiddlemaster = applyRiddlemasterOutput(stateAfterAnswer, nextOutput);
  replaceGameState(stateAfterRiddlemaster);
  res.status(200).json(buildPublicSnapshot(stateAfterRiddlemaster));
});

export const getGameSnapshot = asyncHandler(async (_req: Request, res: Response) => {
  const currentState = getGameStateOrThrow();
  res.status(200).json(buildPublicSnapshot(currentState));
});
