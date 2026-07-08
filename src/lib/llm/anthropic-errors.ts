import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { LLMProviderError, LLMValidationError } from "@/lib/llm/provider";

// Map an error thrown by the Anthropic SDK to the port's typed errors. The SDK throws a
// generic AnthropicError for a structured-output parse OR schema-validation failure, with
// a message starting "Failed to parse structured output".
// That is a contract mismatch (a result arrived but is not schema-valid) - a validation
// failure a caller must NOT retry, distinct from transport/auth/provider errors.
const PARSE_FAILURE_PREFIX = "Failed to parse structured output";

export function toLLMError(err: unknown): LLMValidationError | LLMProviderError {
  if (err instanceof Anthropic.AnthropicError && err.message.startsWith(PARSE_FAILURE_PREFIX)) {
    return new LLMValidationError(err.message, null, undefined);
  }
  const message = err instanceof Error ? err.message : String(err);
  return new LLMProviderError(`Anthropic call failed: ${message}`, { cause: err });
}
