import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { getConfig } from "@/lib/config/env";
import { toLLMError } from "@/lib/llm/anthropic-errors";
import {
  type ContentBlock,
  type LLMProvider,
  type LLMRequest,
  type LLMResult,
  LLMProviderError,
  LLMValidationError,
} from "@/lib/llm/provider";

// The default adapter: maps the port contract onto Anthropic Structured Outputs via
// messages.parse + zodOutputFormat (not tool_use). The SDK validates the response against
// the original Zod schema locally.

// ~1024 tokens. Above this the system prompt gets a 1h ephemeral cache breakpoint (the
// default TTL dropped to 5 min in March 2026); this Anthropic-specific optimization stays
// inside the adapter.
const LARGE_PROMPT_CHARS = 4096;

function buildSystem(system?: string): string | Anthropic.Messages.TextBlockParam[] | undefined {
  if (!system) return undefined;
  if (system.length <= LARGE_PROMPT_CHARS) return system;
  return [{ type: "text", text: system, cache_control: { type: "ephemeral", ttl: "1h" } }];
}

// Translate the port's provider-neutral content blocks to the Anthropic wire shape.
function toAnthropicContent(blocks: ContentBlock[]): Anthropic.Messages.ContentBlockParam[] {
  return blocks.map((b) => {
    if (b.type === "text") return { type: "text", text: b.text };
    if (b.type === "document") {
      return {
        type: "document",
        source: { type: "base64", media_type: "application/pdf", data: b.dataBase64 },
      };
    }
    return {
      type: "image",
      source: { type: "base64", media_type: b.mediaType, data: b.dataBase64 },
    };
  });
}

export function createAnthropicLLM(): LLMProvider {
  let client: Anthropic | undefined;
  const getClient = (): Anthropic => {
    if (!client) {
      const apiKey = getConfig().anthropicApiKey;
      if (!apiKey) {
        throw new LLMProviderError(
          "ANTHROPIC_API_KEY is not set; the Anthropic LLM adapter cannot make calls",
        );
      }
      client = new Anthropic({ apiKey });
    }
    return client;
  };

  return {
    name: "anthropic",
    async complete<T>(req: LLMRequest<T>): Promise<LLMResult<T>> {
      // Construct outside the try so a missing-key config error surfaces as a clean
      // provider failure, not an opaque transport error.
      const client = getClient();
      const system = buildSystem(req.prompt.system);

      try {
        const message = await client.messages.parse({
          model: req.model,
          max_tokens: req.maxTokens,
          ...(system ? { system } : {}),
          messages: [{ role: "user", content: toAnthropicContent(req.content) }],
          output_config: { format: zodOutputFormat(req.schema) },
        });
        const parsed = message.parsed_output;
        if (parsed === null || parsed === undefined) {
          throw new LLMProviderError("Anthropic returned no content to parse");
        }
        return {
          data: parsed,
          provider: "anthropic",
          model: req.model,
          promptVersion: req.prompt.version,
        };
      } catch (err) {
        if (err instanceof LLMProviderError || err instanceof LLMValidationError) throw err;
        throw toLLMError(err);
      }
    },
  };
}
