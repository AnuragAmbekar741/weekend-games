import { z } from "zod";

/** Rejects unknown keys; allows empty JSON object for POST /game/start */
export const startBodySchema = z.object({}).strict();

export type StartBody = z.infer<typeof startBodySchema>;
