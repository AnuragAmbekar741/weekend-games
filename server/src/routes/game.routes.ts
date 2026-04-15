import { Router } from "express";

import * as gameController from "../controllers/game.controller.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { answerBodySchema } from "../schemas/answer.schema.js";
import { startBodySchema } from "../schemas/start.schema.js";

const router = Router();

router.post("/start", validateBody(startBodySchema), gameController.startGame);
router.post("/answer", validateBody(answerBodySchema), gameController.submitAnswer);
router.get("/", gameController.getGameSnapshot);

export default router;
