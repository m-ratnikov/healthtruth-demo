import "server-only";
import { z } from "zod";

// Parse the environment once, fail fast with a clear aggregated error, and expose a
// memoized typed config.
const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
    .default("info"),
  ANTHROPIC_API_KEY: z.string().min(1).optional(),
  ANTHROPIC_MODEL: z.string().min(1).default("claude-sonnet-5"),
});

export type Config = {
  nodeEnv: "development" | "test" | "production";
  isDev: boolean;
  logLevel: string;
  anthropicApiKey?: string;
  anthropicModel: string;
  // True when a real key is present. The UI uses this to label mock vs live mode
  // honestly - the demo never pretends the model ran when it did not.
  llmLive: boolean;
};

export function parseEnv(source: NodeJS.ProcessEnv = process.env): Config {
  const result = EnvSchema.safeParse(source);
  if (!result.success) {
    const issues = result.error.issues
      .map((i) => `  - ${i.path.join(".") || "(env)"}: ${i.message}`)
      .join("\n");
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }
  const e = result.data;
  return {
    nodeEnv: e.NODE_ENV,
    isDev: e.NODE_ENV === "development",
    logLevel: e.LOG_LEVEL,
    anthropicApiKey: e.ANTHROPIC_API_KEY,
    anthropicModel: e.ANTHROPIC_MODEL,
    llmLive: Boolean(e.ANTHROPIC_API_KEY),
  };
}

let cached: Config | undefined;
export function getConfig(): Config {
  if (!cached) cached = parseEnv();
  return cached;
}
