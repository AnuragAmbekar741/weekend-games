# Implementation Plan — Twenty Questions (Backend Only, Single In-Memory Game)

This document follows the **write-a-prd** skill structure ([`skills-lock.json`](skills-lock.json)) and aligns with **nodejs-express-server** practices (middleware chain, JSON body parsing, centralized errors, env-based config, small route handlers). **Scope is backend only.**

---

## Simplest v1 (read this first)

You are playing **locally, one game at a time**. The backend can be **as small as**:

| Include | Skip (for now) |
|--------|----------------|
| One **in-memory JavaScript object** holding current turn, pending question, and history | **`express-session`**, cookies, or any session middleware — **not needed**; nothing must identify “which browser” beyond one implicit playthrough |
| **`POST /game/start`** and **`POST /game/answer`** (+ optional **`GET /game`**) | **`gameId`** in URL or body |
| **No auth** | **Database** / Redis |
| LLM key in **server env** only | Multi-tenant or scaled deployment |

**“Session” in this doc** means *one playthrough* in English only. **Do not** add `express-session` unless you later need multi-tab or multi-user identity.

---

## Problem Statement

We need a **local, single-player** 20 Questions API: one riddlemaster loop backed by an LLM, with a **deterministic engine** enforcing rules. **No authentication**, **no game identifiers**, **no database**—only **one global in-memory game state** (lost on server restart). **gameId**, auth, and persistence are **later**.

---

## Solution

A **thin Express** app keeps **exactly one** `GameState` in memory (module scope). The **LLM** proposes the next yes/no question or a guess (Zod-validated). The **engine** enforces: four-way answers before advancing, **no duplicate questions** (normalize + retry), turn cap (20), end states. Routes do **not** take an id—there is only **one implicit game**.

---

## User Stories (Backend-relevant)

1. As a **client**, I want **`POST /game/start`** to reset and return the first question so a new round begins.
2. As a **client**, I want **`POST /game/answer`** with `{ answer }` so the server advances and returns the next question or outcome.
3. As a **developer**, I want **Zod** on inputs and LLM outputs so state never corrupts.
4. As a **developer**, I want the **LLM API key** only in server env.
5. As a **developer**, I want **clear HTTP errors** (400 / 409 / 500) without leaking stacks in production.
6. As a **developer**, I want **explicit start** so local testing can reset without a DB.

---

## Implementation Decisions

### State (v1)

- **Single `let gameState: GameState | null`** (or `getGameState()` / `setGameState()` in one module). **Not** `express-session`.
- **No `gameId`**, **no auth**, **no DB**. One local player assumed.
- **History:** Completed `{ question, answer }` with `answer ∈ { yes, no, sortOf, dontKnow }`. **Pending question** stored until the next `POST /game/answer`.

### Engine vs LLM

- *LLM generates; engine enforces.* Duplicates, turn limits, and “answer required” stay in **pure functions** (testable without HTTP).

### API (minimal — no ids)

| Method | Path | Purpose |
|--------|------|--------|
| `POST` | `/game/start` | Reset memory; set first question (LLM or fixed string). |
| `POST` | `/game/answer` | Body: `{ answer }`; append history; call LLM; return new snapshot. |
| `GET` | `/game` | Optional: current snapshot if you prefer GET over always returning state from POSTs. |

Mount the router at `/game` (or `/api/game`). Keep **`/health`** separate.

### Express (nodejs-express-server)

- **`express.json()`** first; validate body with Zod.
- **Thin router**; handlers call `gameEngine` + `llmRiddlemaster`; **`next(err)`** + **one error middleware**.
- **Env:** e.g. `OPENAI_API_KEY` via existing `env.ts` pattern.
- **No** auth middleware in v1.

### LLM

- Server-only; structured output validated with Zod before mutating `gameState`.

### Future

- **`gameId`** + `Map` or DB, **auth**, **Redis** — swap storage behind the same engine interface.

---

## Pseudocode — Code layout

```
server/src
  app.ts
  index.ts
  env.ts
  routes/
    game.routes.ts       # POST /game/start, POST /game/answer, GET /game
  services/
    gameState.ts         # single in-memory GameState (not express-session)
    gameEngine.ts        # pure: normalizeQuestion, isDuplicate, applyAnswer, applyLlmTurn
    llmRiddlemaster.ts   # LLM + Zod + duplicate retry
  schemas/
    answer.zod.ts
    llmTurn.zod.ts
    gameState.zod.ts
  middleware/
    error.middleware.ts
```

**In-memory game (singleton)**

```pseudo
// gameState.ts — NOT express-session
let gameState: GameState | null = null

function reset(): void
  gameState = initialGame()

function get(): GameState
  if gameState === null then throw AppError("No active game", 404)

function replace(next: GameState): void
  gameState = next
```

**`POST /game/start`**

```pseudo
reset()
first = llmRiddlemaster.firstQuestion() OR fixedQuestion
replace(applyNewQuestion(get(), first))
return json(snapshot(get()))
```

**`POST /game/answer`**

```pseudo
body = AnswerSchema.parse(req.body)
s = get()
if s.status !== "awaiting_answer" then throw 409
s2 = gameEngine.applyAnswer(s, body.answer)
if s2.status === "ended" then replace(s2); return json(snapshot(s2))

turn = llmRiddlemaster.nextTurn(s2.history, s2.turnContext)
s3 = gameEngine.applyLlmTurn(s2, turn)
replace(s3)
return json(snapshot(s3))
```

**Engine (pure)**

```pseudo
normalizeQuestion(q) → trim, lowerCase, collapse spaces
isDuplicate(q, history) → compare normalized
applyAnswer(state, answer) → append completed row, clear pending
applyLlmTurn(state, llmOutput) → guess terminal OR set new pending question; reject duplicates for retry at LLM layer
```

**App**

```pseudo
app.use(express.json())
app.use("/game", gameRouter)
app.use(notFoundHandler)
app.use(errorMiddleware)
```

---

## Testing Decisions

- Unit-test **`gameEngine`** and Zod without HTTP or LLM.
- Integration-test **`/game`** routes with **supertest** and **mocked** LLM.

---

## Out of Scope

- Frontend wiring.
- **`express-session`**, cookies, auth, **`gameId`**, DB.
- Voice/STT/TTS.

---

## Further Notes

- If you ever need **multiple concurrent games**, introduce **`gameId`** and a **Map**—not session cookies—unless you need browser identity.

---

## Phased rollout (backend)

1. Zod + **`gameEngine`** with mocked LLM.
2. **`gameState` + `/game` routes** (start / answer / optional GET).
3. Real LLM + structured output + duplicate retry.
4. Tighten production errors and `.env.example`.
