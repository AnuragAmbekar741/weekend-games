import { HttpError } from "../lib/httpError.js";

import type { GameState } from "./gameEngine.js";

let currentGameState: GameState | null = null;

export function resetGameState(): void {
  currentGameState = null;
}

export function replaceGameState(nextState: GameState): void {
  currentGameState = nextState;
}

export function getGameStateOrThrow(): GameState {
  if (currentGameState === null) {
    throw new HttpError(404, "No active game");
  }
  return currentGameState;
}

export function tryGetGameState(): GameState | null {
  return currentGameState;
}
