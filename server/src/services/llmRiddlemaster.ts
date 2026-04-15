import { createXai } from "@ai-sdk/xai";
import {
  APICallError,
  generateObject,
  NoObjectGeneratedError,
} from "ai";

import { env } from "../env.js";
import { HttpError } from "../lib/httpError.js";
import {
  finalGuessSchema,
  firstQuestionSchema,
  nextTurnSchema,
  toRiddlemasterOutput,
  type NextTurnGenerated,
} from "../schemas/riddlemasterOutput.schema.js";
import {
  MAX_RIDDLEMASTER_MOVES,
  isDuplicateQuestion,
  normalizeQuestionText,
  type PlayerAnswer,
  type RiddlemasterOutput,
} from "./gameEngine.js";
import {
  buildFirstQuestionUserPrompt,
  buildNextTurnUserPrompt,
  RIDDLEMASTER_SYSTEM_PROMPT,
} from "./riddlemasterPrompts.js";

const DUPLICATE_RETRY_LIMIT = 3;
const LOG_TRUNCATE_CHARS = 8000;

function truncateForLog(value: string | undefined): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (value.length <= LOG_TRUNCATE_CHARS) {
    return value;
  }
  return `${value.slice(0, LOG_TRUNCATE_CHARS)}…[truncated ${value.length - LOG_TRUNCATE_CHARS} chars]`;
}

function logRiddlemasterLlmError(phase: string, error: unknown): void {
  console.error("[riddlemaster]", phase, "LLM call failed");

  if (APICallError.isInstance(error)) {
    console.error("[riddlemaster]", phase, {
      kind: "APICallError",
      statusCode: error.statusCode,
      url: error.url,
      responseBody: truncateForLog(error.responseBody),
      isRetryable: error.isRetryable,
      data: error.data,
    });
    return;
  }

  if (NoObjectGeneratedError.isInstance(error)) {
    console.error("[riddlemaster]", phase, {
      kind: "NoObjectGeneratedError",
      finishReason: error.finishReason,
      text: truncateForLog(error.text),
      cause: error.cause,
    });
    return;
  }

  if (error instanceof Error) {
    console.error("[riddlemaster]", phase, {
      kind: "Error",
      name: error.name,
      message: error.message,
      stack: error.stack,
      cause: "cause" in error ? (error as Error & { cause?: unknown }).cause : undefined,
    });
    return;
  }

  console.error("[riddlemaster]", phase, { kind: "unknown", value: String(error) });
}

function getChatModel() {
  const provider = createXai({ apiKey: env.xaiApiKey });
  return provider(env.xaiModel);
}

function mapLlmFailureToHttpError(_error: unknown): HttpError {
  return new HttpError(
    502,
    "The riddlemaster could not produce a valid move. Please try again.",
  );
}

export async function requestFirstQuestion(): Promise<RiddlemasterOutput> {
  if (env.nodeEnv !== "production") {
    console.info("[riddlemaster] requestFirstQuestion", { model: env.xaiModel });
  }
  const userPrompt = buildFirstQuestionUserPrompt();
  try {
    const result = await generateObject({
      model: getChatModel(),
      schema: firstQuestionSchema,
      schemaName: "FirstQuestion",
      schemaDescription: "The opening yes/no question for 20 Questions",
      system: RIDDLEMASTER_SYSTEM_PROMPT,
      prompt: userPrompt,
    });
    return toRiddlemasterOutput(result.object);
  } catch (error) {
    logRiddlemasterLlmError("requestFirstQuestion", error);
    throw mapLlmFailureToHttpError(error);
  }
}

export async function requestNextTurn(
  completedHistory: { questionText: string; answer: PlayerAnswer }[],
  riddlemasterMovesEmitted: number,
): Promise<RiddlemasterOutput> {
  const nextMoveNumber = riddlemasterMovesEmitted + 1;

  if (nextMoveNumber > MAX_RIDDLEMASTER_MOVES) {
    throw new HttpError(500, "Engine error: no riddlemaster move slot remaining");
  }

  if (nextMoveNumber === MAX_RIDDLEMASTER_MOVES) {
    return requestFinalGuess(completedHistory);
  }

  const baseUserPrompt = buildNextTurnUserPrompt(
    completedHistory,
    nextMoveNumber,
    MAX_RIDDLEMASTER_MOVES,
  );

  for (let attempt = 1; attempt <= DUPLICATE_RETRY_LIMIT; attempt += 1) {
    if (env.nodeEnv !== "production") {
      console.info("[riddlemaster] requestNextTurn", {
        model: env.xaiModel,
        attempt,
        nextMoveNumber,
      });
    }

    const attemptPrompt =
      attempt === 1
        ? baseUserPrompt
        : `${baseUserPrompt}

IMPORTANT: Your previous question was a duplicate of an earlier question. Ask a different yes/no question that has not been asked yet.`;

    let result: { object: NextTurnGenerated };
    try {
      result = await generateObject({
        model: getChatModel(),
        schema: nextTurnSchema,
        schemaName: "NextRiddlemasterTurn",
        schemaDescription: "Next yes/no question or an early final guess",
        system: RIDDLEMASTER_SYSTEM_PROMPT,
        prompt: attemptPrompt,
      });
    } catch (error) {
      logRiddlemasterLlmError(`requestNextTurn:attempt${attempt}`, error);
      throw mapLlmFailureToHttpError(error);
    }

    const output = toRiddlemasterOutput(result.object);

    if (output.kind === "question") {
      const normalized = normalizeQuestionText(output.questionText);
      if (isDuplicateQuestion(normalized, completedHistory)) {
        continue;
      }
    }

    return output;
  }

  throw new HttpError(
    502,
    "The riddlemaster repeated questions too many times. Please start a new game.",
  );
}

async function requestFinalGuess(
  completedHistory: { questionText: string; answer: PlayerAnswer }[],
): Promise<RiddlemasterOutput> {
  if (env.nodeEnv !== "production") {
    console.info("[riddlemaster] requestFinalGuess", { model: env.xaiModel });
  }
  const userPrompt = buildNextTurnUserPrompt(
    completedHistory,
    MAX_RIDDLEMASTER_MOVES,
    MAX_RIDDLEMASTER_MOVES,
  );

  try {
    const result = await generateObject({
      model: getChatModel(),
      schema: finalGuessSchema,
      schemaName: "FinalGuess",
      schemaDescription: "Final single-object guess on the last allowed move",
      system: RIDDLEMASTER_SYSTEM_PROMPT,
      prompt: userPrompt,
    });
    return toRiddlemasterOutput(result.object);
  } catch (error) {
    logRiddlemasterLlmError("requestFinalGuess", error);
    throw mapLlmFailureToHttpError(error);
  }
}
