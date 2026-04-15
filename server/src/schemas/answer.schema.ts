import { z } from "zod";

export const answerBodySchema = z.object({
  answer: z.enum(["yes", "no", "sortOf", "dontKnow"]),
});

export type AnswerBody = z.infer<typeof answerBodySchema>;
