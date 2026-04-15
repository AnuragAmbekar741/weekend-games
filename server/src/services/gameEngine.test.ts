import { describe, expect, it } from "vitest";

import { HttpError } from "../lib/httpError.js";
import {
  MAX_RIDDLEMASTER_MOVES,
  applyFirstRiddlemasterOutput,
  applyRiddlemasterOutput,
  createEmptyBaseState,
  endGamePlayerWonMaxQuestions,
  resolveGuessAfterPlayerAnswer,
  type GameState,
} from "./gameEngine.js";

describe("applyFirstRiddlemasterOutput", () => {
  it("throws when the first output is not a question", () => {
    expect(() =>
      applyFirstRiddlemasterOutput({ kind: "guess", guessText: "x" }),
    ).toThrow("First riddlemaster output must be a question");
  });
});

describe("applyRiddlemasterOutput", () => {
  it("throws HttpError 500 when the question duplicates normalized prior text", () => {
    const base: GameState = {
      ...createEmptyBaseState(),
      completedHistory: [{ questionText: "Is it ALIVE?", answer: "yes" }],
      riddlemasterMovesEmitted: 1,
    };

    let thrown: unknown;
    try {
      applyRiddlemasterOutput(base, {
        kind: "question",
        questionText: "  is it   alive? ",
      });
    } catch (e) {
      thrown = e;
    }
    expect(thrown).toBeInstanceOf(HttpError);
    expect((thrown as HttpError).statusCode).toBe(500);
    expect((thrown as HttpError).message).toBe("Duplicate question from riddlemaster");
  });

  it("throws when applying another move would exceed max riddlemaster moves", () => {
    const atCap: GameState = {
      ...createEmptyBaseState(),
      riddlemasterMovesEmitted: MAX_RIDDLEMASTER_MOVES,
      pendingQuestionText: "Last?",
      pendingIsGuess: false,
    };

    expect(() =>
      applyRiddlemasterOutput(atCap, {
        kind: "question",
        questionText: "One too many",
      }),
    ).toThrow("Invalid transition: would exceed max riddlemaster moves");
  });
});

describe("resolveGuessAfterPlayerAnswer", () => {
  const guessState: GameState = {
    ...createEmptyBaseState(),
    riddlemasterMovesEmitted: 2,
    pendingQuestionText: "Is it a cat?",
    pendingIsGuess: true,
  };

  it("ends with ai_won when the player answers yes", () => {
    const next = resolveGuessAfterPlayerAnswer(guessState, "yes");
    expect(next.phase).toBe("ended");
    expect(next.outcome).toEqual({ kind: "ai_won", guessText: "Is it a cat?" });
  });

  it("ends with player_won_wrong_guess when the player answers no", () => {
    const next = resolveGuessAfterPlayerAnswer(guessState, "no");
    expect(next.phase).toBe("ended");
    expect(next.outcome).toEqual({
      kind: "player_won_wrong_guess",
      guessText: "Is it a cat?",
    });
  });
});

describe("endGamePlayerWonMaxQuestions", () => {
  it("sets phase ended and outcome player_won_max_questions", () => {
    const playing: GameState = {
      ...createEmptyBaseState(),
      riddlemasterMovesEmitted: MAX_RIDDLEMASTER_MOVES,
      pendingQuestionText: "Q",
      pendingIsGuess: false,
    };

    const next = endGamePlayerWonMaxQuestions(playing);
    expect(next.phase).toBe("ended");
    expect(next.outcome).toEqual({ kind: "player_won_max_questions" });
    expect(next.pendingQuestionText).toBeNull();
    expect(next.pendingIsGuess).toBe(false);
  });
});
