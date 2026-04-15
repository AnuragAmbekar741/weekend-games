import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";

import { app } from "./app.js";
import { resetGameState } from "./services/gameState.js";

describe("POST /game/start", () => {
  beforeEach(() => {
    resetGameState();
  });

  it("returns 200 with a valid snapshot (first question)", async () => {
    const res = await request(app).post("/game/start").send({}).expect(200);

    expect(res.body).toMatchObject({
      phase: "awaiting_answer",
      pendingIsGuess: false,
      outcome: null,
    });
    expect(res.body.pendingQuestionText).toBeTruthy();
    expect(typeof res.body.pendingQuestionText).toBe("string");
    expect(res.body.completedHistory).toEqual([]);
    expect(res.body.riddlemasterMovesEmitted).toBe(1);
  });
});

describe("GET /health", () => {
  it("returns ok status and ISO timestamp", async () => {
    const res = await request(app).get("/health").expect(200);

    expect(res.body.status).toBe("ok");
    expect(typeof res.body.timestamp).toBe("string");
    expect(() => new Date(res.body.timestamp).toISOString()).not.toThrow();
  });
});

describe("GET /game", () => {
  beforeEach(() => {
    resetGameState();
  });

  it("returns 404 when there is no active game", async () => {
    const res = await request(app).get("/game").expect(404);

    expect(res.body.error).toBe("No active game");
  });

  it("returns 200 with the same snapshot shape after start", async () => {
    const started = await request(app).post("/game/start").send({}).expect(200);

    const res = await request(app).get("/game").expect(200);

    expect(res.body).toEqual(started.body);
  });
});

describe("POST /game/answer validation", () => {
  beforeEach(() => {
    resetGameState();
  });

  it("returns 400 when answer is not a valid enum value", async () => {
    await request(app).post("/game/start").send({}).expect(200);

    const res = await request(app)
      .post("/game/answer")
      .send({ answer: "maybe" })
      .expect(400);

    expect(res.body.error).toContain("answer");
  });

  it("returns 400 when body is missing answer", async () => {
    await request(app).post("/game/start").send({}).expect(200);

    const res = await request(app).post("/game/answer").send({}).expect(400);

    expect(res.body.error).toContain("answer");
  });
});

describe("POST /game/start validation", () => {
  beforeEach(() => {
    resetGameState();
  });

  it("returns 400 when body has unknown keys (strict schema)", async () => {
    const res = await request(app).post("/game/start").send({ foo: 1 }).expect(400);

    expect(res.body.error).toBeTruthy();
  });
});

describe("POST /game/answer when game is not awaiting an answer", () => {
  beforeEach(() => {
    resetGameState();
  });

  it("returns 409 after the game has ended", async () => {
    await request(app).post("/game/start").send({}).expect(200);

    for (let i = 0; i < 19; i++) {
      await request(app).post("/game/answer").send({ answer: "no" }).expect(200);
    }

    await request(app).post("/game/answer").send({ answer: "no" }).expect(200);

    const res = await request(app).post("/game/answer").send({ answer: "no" }).expect(409);

    expect(res.body.error).toBe("Game is not awaiting an answer");
  });
});
