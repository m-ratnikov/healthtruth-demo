import "server-only";
import {
  type LLMProvider,
  type LLMRequest,
  type LLMResult,
  LLMValidationError,
} from "@/lib/llm/provider";

// A deterministic, no-network, no-key provider. This is the mock-extraction fallback:
// when no ANTHROPIC_API_KEY is set, the extraction MODEL is
// stubbed with canned output per sample report. The canned object is still run through
// the caller's own schema, so the mock exercises the SAME validation path as the real
// adapter - only the model call is faked, never the trust layer downstream of it.
export function createFakeLLM(handler: (req: LLMRequest<unknown>) => unknown): LLMProvider {
  return {
    name: "fake",
    complete<T>(req: LLMRequest<T>): Promise<LLMResult<T>> {
      const produced = handler(req);
      const parsed = req.schema.safeParse(produced);
      if (!parsed.success) {
        return Promise.reject(
          new LLMValidationError(
            "fake provider output failed schema validation",
            parsed.error.issues,
            produced,
          ),
        );
      }
      return Promise.resolve({
        data: parsed.data,
        provider: "fake",
        model: req.model,
        promptVersion: req.prompt.version,
      });
    },
  };
}
