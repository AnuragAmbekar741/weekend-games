import cors from "cors";
import express from "express";

import { env } from "./env.js";
import { errorHandler } from "./middleware/error.middleware.js";
import gameRouter from "./routes/game.routes.js";
import healthRouter from "./routes/health.js";

export const app = express();

if (env.corsOrigin !== null) {
  app.use(
    cors({
      origin: env.corsOrigin,
      credentials: true,
    }),
  );
}

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/health", healthRouter);
app.use("/game", gameRouter);

app.use((_req, res) => {
  res.status(404).json({ error: "Not found" });
});

app.use(errorHandler);
