import type { GameSnapshot, GameErrorBody } from "../types/gameSnapshot";
import type { AnswerKind } from "../types/answer";

function getApiBaseUrl(): string {
  const base = import.meta.env.VITE_API_BASE_URL;
  if (typeof base === "string" && base.length > 0) {
    return base.replace(/\/$/, "");
  }
  return "";
}

async function parseJsonOrThrow(response: Response): Promise<unknown> {
  const text = await response.text();
  if (text === "") {
    return null;
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new Error("Invalid JSON from server");
  }
}

function getErrorMessage(body: unknown): string {
  if (
    body !== null &&
    typeof body === "object" &&
    "error" in body &&
    typeof (body as GameErrorBody).error === "string"
  ) {
    return (body as GameErrorBody).error;
  }
  return "Request failed";
}

export async function postGameStart(): Promise<GameSnapshot> {
  const url = `${getApiBaseUrl()}/game/start`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
  });

  const body = await parseJsonOrThrow(response);

  if (!response.ok) {
    throw new Error(getErrorMessage(body));
  }

  return body as GameSnapshot;
}

export async function postGameAnswer(answer: AnswerKind): Promise<GameSnapshot> {
  const url = `${getApiBaseUrl()}/game/answer`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ answer }),
  });

  const body = await parseJsonOrThrow(response);

  if (!response.ok) {
    throw new Error(getErrorMessage(body));
  }

  return body as GameSnapshot;
}

export async function getGameSnapshot(): Promise<GameSnapshot> {
  const url = `${getApiBaseUrl()}/game`;
  const response = await fetch(url, { method: "GET" });
  const body = await parseJsonOrThrow(response);

  if (!response.ok) {
    throw new Error(getErrorMessage(body));
  }

  return body as GameSnapshot;
}
