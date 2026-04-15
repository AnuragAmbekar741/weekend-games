# 20 Questions — Voice-Controlled Riddlemaster

A voice-first web game modeled directly on Weekend's flagship LLM-native title. The player thinks of any real-world object. An AI "riddlemaster" asks yes/no questions out loud and tries to guess the object within 20 tries. Every question is generated on the fly by a large language model — there's no fixed tree, no script — so no two games are ever the same.

---

## The pitch

Classic 20 Questions, but the AI is the one guessing. You think of something — a lion, a toothbrush, the Eiffel Tower, anything. The riddlemaster speaks a question. You answer with your voice: "yes," "no," "kind of," "I don't know." The riddlemaster listens, thinks, and asks the next question. Somewhere before question 20, it makes its guess.

The interesting thing isn't the game — everyone knows 20 Questions. The interesting thing is how the AI plays it. A fixed decision tree would feel robotic and repetitive. An unbounded LLM would ask the same question twice, forget what it learned three turns ago, or guess wildly. The craft is in the middle — giving the AI enough freedom to feel alive, while keeping enough structure that it actually plays the game well.

---

## How it plays

The game runs in a browser. Here's the loop:

1. Player clicks **Start** and thinks of an object in their head.
2. The riddlemaster speaks a question aloud: _"Is it a living thing?"_
3. Player answers by voice: _"Yes."_
4. The answer appears on screen, the riddlemaster thinks, and asks the next question.
5. Repeat until either the riddlemaster guesses correctly (AI wins) or reaches question 20 without guessing (player wins).

A real exchange looks like this:

```
Riddlemaster: "Is it a living thing?"
You: "Yes."

Riddlemaster: "Is it a mammal?"
You: "Yes."

Riddlemaster: "Is it bigger than a dog?"
You: "Sort of."

Riddlemaster: "Does it live in the wild?"
You: "No."

Riddlemaster: "Is it commonly kept as a pet?"
You: "Yes."

... (several turns later) ...

Riddlemaster: "I think it's a cat."
You: "Yes!"

🎉 The riddlemaster won in 11 questions.
```

No typing, no tapping — everything is voice. If the player prefers, on-screen buttons (`Yes` / `No` / `Sort of` / `I don't know`) are always available as a fallback.

---

## The world and the rules

### The player

- Thinks of one real-world object at the start. Can be anything — an animal, a place, a food, a fictional character, a concept.
- Answers each question with one of four responses: **yes**, **no**, **sort of**, or **I don't know**.
- Wins if the riddlemaster can't guess within 20 questions.

### The riddlemaster

- Must ask yes/no-answerable questions only.
- Cannot repeat a question it already asked.
- Must track what it has learned — if you said "yes" to "is it a mammal," it shouldn't later ask "is it a plant."
- Must make a final guess at or before turn 20. If it's saved a guess for turn 20 and is wrong, the player wins.
- Can make a guess earlier than turn 20 if it's confident — but a wrong guess ends the game in the player's favor.

### The scoring

- **AI wins** = correct guess in N questions. The lower N, the better.
- **Player wins** = 20 questions reached without a correct guess.
- There's no points system beyond that. It's a single round per game.

---

## What makes the riddlemaster feel alive

Three things, all happening under the hood:

**1. Every question is generated in context.**
The AI sees the full history of prior questions and answers on every turn, and generates a new question designed to maximize information gain. Early questions are broad ("is it alive?"); later questions narrow in ("is it native to Africa?").

**2. Voice input is forgiving.**
Nobody says "yes" crisply. They say "yeah," "yep," "uh-huh," "kinda," "nope," "I dunno." The game normalizes all of that into the four canonical answers before the AI sees it. The player doesn't have to think about how to answer — they just answer.

**3. The AI reasons before it speaks.**
Every turn, the model can produce a short internal rationale before committing to its question or guess. In debug mode you can see it. Without debug, you just see better questions.

---

## What's deliberately out of scope

- No multiplayer.
- No account, login, or persistence — every game is a fresh round.
- No game history beyond the current round.
- No custom difficulty or domain restriction (e.g., "animals only") — the AI handles anything.
- No mobile app — browser only. Web Speech API works on Chrome desktop and mobile.
- No visuals beyond the question text, the history, and simple buttons.

The scope is tight on purpose. The interesting part is the AI-engine interplay, not UI polish.

---

## The technology

### Stack — TypeScript end-to-end

| Layer            | Choice                                          | Why                                                                                                           |
| ---------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| **Frontend**     | React 18 + Vite + TypeScript                    | Matches Weekend's production stack. Vite is zero-config and fast.                                             |
| **Voice input**  | Web Speech API (`SpeechRecognition`)            | Browser-native, free, no API key. Available in Chrome.                                                        |
| **Voice output** | Web Speech Synthesis (`speechSynthesis`)        | Browser-native text-to-speech for the riddlemaster.                                                           |
| **Backend**      | Node + Express + TypeScript                     | Matches Weekend's backend. Thin proxy — its only job is to talk to the LLM.                                   |
| **LLM layer**    | Vercel AI SDK (`ai` + `@ai-sdk/openai`)         | Industry-standard TS framework for structured LLM outputs. The TypeScript equivalent of Python's pydantic-ai. |
| **Schemas**      | Zod                                             | Runtime validation + type inference for LLM outputs. The TS equivalent of Pydantic.                           |
| **Language**     | TypeScript everywhere, `strict: true`, no `any` |                                                                                                               |

### Why a separate backend

LLM calls go through a Node backend instead of directly from the browser. Two reasons:

1. **Security.** The OpenAI API key never touches the client.
2. **Structure.** The game engine (state, rules, turn logic) lives server-side where it's harder to tamper with.

This is how Weekend builds too. Mentioning this out loud during the interview signals security awareness.

### Why TypeScript top to bottom

- Weekend's stated stack is Swift/UIKit for iOS, Kotlin for Android, and **TypeScript + Node for backend**. Matching this tells them you already think in their world.
- The game has a shared `Action` type (question vs. guess) that benefits enormously from discriminated unions — a TS feature Cursor will get wrong if you don't steer it.
- Zod schemas double as runtime validators and as TypeScript types. One source of truth.

---

## The architectural idea in one sentence

> **The LLM generates. The engine enforces.**

The LLM decides what question to ask or what to guess. The engine tracks turn count, prevents repeat questions, validates that every output fits the allowed schema, and decides when the game ends. Neither side tries to do the other's job.

That separation — **creative AI bounded by a deterministic rules layer** — is the same principle behind Wit's End and every other LLM-native Weekend game. Building it small here is practice for building it big there.

---

## Success criteria

The build works if a player can:

1. Open the app in Chrome, click Start, and think of something.
2. Hear the riddlemaster ask a question out loud.
3. Answer by voice, and have that answer correctly classified as yes/no/sort-of/idk.
4. See the question and their answer appear in a running history on screen.
5. Eventually have the riddlemaster either guess correctly or run out of turns.
6. See a clear end-of-game summary.

Polish is optional. The loop working end-to-end is the goal.

---

## Controls (quick reference)

| You want to…           | Do this                                                                           |
| ---------------------- | --------------------------------------------------------------------------------- |
| Answer a question      | Say "yes," "no," "sort of," or "I don't know" — OR click the corresponding button |
| Start a new game       | Click **Start**                                                                   |
| Give up mid-game       | Click **End game**                                                                |
| See the AI's reasoning | Toggle **Debug mode** in the header                                               |

---

## Design philosophy in one line

> **The player speaks. The engine listens. The LLM thinks. The engine decides what happens. The LLM speaks back.**

That's the whole game — and it's the whole pattern behind every game Weekend ships.
