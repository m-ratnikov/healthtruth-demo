import "server-only";
import pino from "pino";

// Reads its level straight from the environment with a safe default so it exists before
// config validation runs.
const level = process.env.LOG_LEVEL ?? "info";
const isDev = (process.env.NODE_ENV ?? "development") === "development";

export const logger = pino({
  level,
  redact: {
    paths: ["apiKey", "*.apiKey", "token", "*.token", "*.authorization"],
    censor: "[redacted]",
  },
  ...(isDev
    ? {
        transport: {
          target: "pino-pretty",
          options: { colorize: true, translateTime: "SYS:standard" },
        },
      }
    : {}),
});
