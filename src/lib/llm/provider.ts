import "server-only";
import type { z } from "zod";

// The LLMProvider port: all data-returning LLM calls go through one provider-neutral,
// Zod-validated contract. Concrete adapters (Anthropic, the mock fake) implement it and
// are reached only through ./index (getLLM).

export interface Prompt {
  readonly name: string;
  readonly version: string;
  readonly system?: string;
}

// A content block is either plain text or a document/image the model reads natively.
// Claude reads PDFs and photos directly (document / image content blocks), so lab
// extraction needs no OCR or pdf-parse plumbing - the model does the reading.
export type ContentBlock =
  | { type: "text"; text: string }
  | { type: "document"; mediaType: "application/pdf"; dataBase64: string }
  | {
      type: "image";
      mediaType: "image/png" | "image/jpeg" | "image/webp";
      dataBase64: string;
    };

export interface LLMRequest<T> {
  prompt: Prompt;
  content: ContentBlock[];
  schema: z.ZodType<T>;
  model: string;
  maxTokens: number;
}

export interface LLMResult<T> {
  data: T;
  provider: string;
  model: string;
  promptVersion: string;
}

export interface LLMProvider {
  readonly name: string;
  complete<T>(req: LLMRequest<T>): Promise<LLMResult<T>>;
}

// Typed failures: a caller can branch on `kind` to retry a transient provider failure
// versus surface a contract mismatch (a result arrived but did not satisfy the schema).
export class LLMValidationError extends Error {
  readonly kind = "validation" as const;
  readonly issues: unknown;
  readonly raw: unknown;
  constructor(message: string, issues: unknown, raw: unknown) {
    super(message);
    this.name = "LLMValidationError";
    this.issues = issues;
    this.raw = raw;
  }
}

export class LLMProviderError extends Error {
  readonly kind = "provider" as const;
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "LLMProviderError";
  }
}
