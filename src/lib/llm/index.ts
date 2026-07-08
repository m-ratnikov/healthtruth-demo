import "server-only";
import { createAnthropicLLM } from "@/lib/llm/anthropic";
import type { LLMProvider } from "@/lib/llm/provider";

// The composition point: the only module that wires the default concrete adapter. Lazy +
// memoized so importing is side-effect-free and the client is built once. Constructing
// the adapter does not require the API key; a missing key fails only on an actual call.
let defaultProvider: LLMProvider | undefined;

export function getLLM(): LLMProvider {
  if (!defaultProvider) defaultProvider = createAnthropicLLM();
  return defaultProvider;
}

export { createFakeLLM } from "@/lib/llm/fake";
export type { LLMProvider, LLMRequest, LLMResult, Prompt, ContentBlock } from "@/lib/llm/provider";
export { LLMValidationError, LLMProviderError } from "@/lib/llm/provider";
