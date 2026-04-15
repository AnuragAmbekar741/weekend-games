import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const NODE_ENVS = ["development", "production", "test"] as const;

const rawEnvSchema = z.object({
  NODE_ENV: z.string().optional(),
  PORT: z.string().optional(),
  USE_MOCK_RIDDLEMASTER: z.string().optional(),
  XAI_API_KEY: z.string().optional(),
  XAI_MODEL: z.string().optional(),
  CORS_ORIGIN: z.string().optional(),
});

function parseBoolEnv(raw: string | undefined, defaultValue: boolean): boolean {
  if (raw === undefined || raw.trim() === "") {
    return defaultValue;
  }
  const n = raw.trim().toLowerCase();
  if (["true", "1", "yes"].includes(n)) {
    return true;
  }
  if (["false", "0", "no"].includes(n)) {
    return false;
  }
  return defaultValue;
}

const envSchema = rawEnvSchema
  .superRefine((data, ctx) => {
    const nodeEnv = data.NODE_ENV?.trim();
    if (nodeEnv !== undefined && nodeEnv !== "") {
      if (!NODE_ENVS.includes(nodeEnv as (typeof NODE_ENVS)[number])) {
        ctx.addIssue({
          code: "custom",
          message: `Invalid NODE_ENV: "${data.NODE_ENV}". Expected one of: ${NODE_ENVS.join(", ")}`,
          path: ["NODE_ENV"],
        });
      }
    }

    const portRaw = data.PORT?.trim();
    if (portRaw !== undefined && portRaw !== "") {
      const parsed = Number.parseInt(portRaw, 10);
      if (
        Number.isNaN(parsed) ||
        !Number.isInteger(parsed) ||
        parsed < 1 ||
        parsed > 65535
      ) {
        ctx.addIssue({
          code: "custom",
          message: `Invalid PORT: "${data.PORT}". Expected an integer from 1 to 65535.`,
          path: ["PORT"],
        });
      }
    }

    const mockRaw = data.USE_MOCK_RIDDLEMASTER?.trim();
    if (mockRaw !== undefined && mockRaw !== "") {
      const lower = mockRaw.toLowerCase();
      if (!["true", "1", "yes", "false", "0", "no"].includes(lower)) {
        ctx.addIssue({
          code: "custom",
          message: `Invalid USE_MOCK_RIDDLEMASTER: "${data.USE_MOCK_RIDDLEMASTER}". Expected true/false, 1/0, or yes/no.`,
          path: ["USE_MOCK_RIDDLEMASTER"],
        });
      }
    }

    const useMockRiddlemaster = parseBoolEnv(data.USE_MOCK_RIDDLEMASTER, true);
    const xaiApiKey = data.XAI_API_KEY?.trim() ?? "";
    if (!useMockRiddlemaster && xaiApiKey === "") {
      ctx.addIssue({
        code: "custom",
        message:
          "XAI_API_KEY is required when USE_MOCK_RIDDLEMASTER is false (LLM riddlemaster enabled).",
        path: ["XAI_API_KEY"],
      });
    }
  })
  .transform((data) => {
    const nodeEnvRaw = data.NODE_ENV?.trim();
    const nodeEnv =
      nodeEnvRaw === undefined || nodeEnvRaw === ""
        ? "development"
        : (nodeEnvRaw as (typeof NODE_ENVS)[number]);

    const portRaw = data.PORT?.trim();
    const port =
      portRaw === undefined || portRaw === ""
        ? 3000
        : Number.parseInt(portRaw, 10);

    const useMockRiddlemaster = parseBoolEnv(data.USE_MOCK_RIDDLEMASTER, true);

    const xaiApiKey = data.XAI_API_KEY?.trim() ?? "";
    const xaiModelRaw = data.XAI_MODEL?.trim();
    const xaiModel =
      xaiModelRaw === undefined || xaiModelRaw === ""
        ? "grok-4.20-reasoning"
        : xaiModelRaw;

    const corsRaw = data.CORS_ORIGIN?.trim() ?? "";
    const corsOrigin = corsRaw === "" ? null : corsRaw;

    return {
      nodeEnv,
      port,
      useMockRiddlemaster,
      xaiApiKey,
      xaiModel,
      corsOrigin,
    };
  });

const parsed = envSchema.safeParse({
  NODE_ENV: process.env.NODE_ENV,
  PORT: process.env.PORT,
  USE_MOCK_RIDDLEMASTER: process.env.USE_MOCK_RIDDLEMASTER,
  XAI_API_KEY: process.env.XAI_API_KEY,
  XAI_MODEL: process.env.XAI_MODEL,
  CORS_ORIGIN: process.env.CORS_ORIGIN,
});

if (!parsed.success) {
  console.error("[env] Invalid environment variables:");
  console.error(z.treeifyError(parsed.error));
  process.exit(1);
}

export const env = parsed.data;

export type Env = z.infer<typeof envSchema>;
