"use server";

import { getConfig } from "@/lib/config/env";
import { createFakeLLM, getLLM, type ContentBlock } from "@/lib/llm";
import { logger } from "@/lib/log";
import { getSample } from "@/lib/samples";
import { runExtraction, type ExtractionResult } from "@/lib/extraction/pipeline";

export type ActionResult =
  | { ok: true; result: ExtractionResult }
  | { ok: false; error: string };

const UPLOAD_MEDIA: Record<string, ContentBlock["type"]> = {
  "application/pdf": "document",
  "image/png": "image",
  "image/jpeg": "image",
  "image/webp": "image",
};
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

// Run a built-in synthetic sample. In mock mode (no API key) the extraction model is
// stubbed with the sample's canned output; the trust layer still runs for real. With a
// key set, the sample's document text is sent to Claude for a genuine extraction.
export async function analyzeSample(sampleId: string): Promise<ActionResult> {
  const sample = getSample(sampleId);
  if (!sample) return { ok: false, error: "Unknown sample." };

  const live = getConfig().llmLive;
  const content: ContentBlock[] = [{ type: "text", text: sample.documentText }];
  const llm = live ? getLLM() : createFakeLLM(() => sample.canned);

  try {
    const result = await runExtraction(content, llm, live ? "live" : "mock");
    return { ok: true, result };
  } catch (err) {
    logger.error({ err, sampleId }, "sample extraction failed");
    return { ok: false, error: friendly(err) };
  }
}

// Extract from a user-uploaded PDF or photo. Requires a real key - there is nothing
// honest to mock here (we cannot read an arbitrary file without the model).
export async function analyzeUpload(formData: FormData): Promise<ActionResult> {
  if (!getConfig().llmLive) {
    return {
      ok: false,
      error:
        "Uploads need a real ANTHROPIC_API_KEY. Without one, try a built-in sample to see the trust layer in mock mode.",
    };
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "No file received." };
  }
  const kind = UPLOAD_MEDIA[file.type];
  if (!kind) {
    return { ok: false, error: `Unsupported file type "${file.type}". Use PDF, PNG, JPEG or WebP.` };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return { ok: false, error: "File is larger than 10 MB." };
  }

  const dataBase64 = Buffer.from(await file.arrayBuffer()).toString("base64");
  const content: ContentBlock[] =
    kind === "document"
      ? [{ type: "document", mediaType: "application/pdf", dataBase64 }]
      : [
          {
            type: "image",
            mediaType: file.type as "image/png" | "image/jpeg" | "image/webp",
            dataBase64,
          },
        ];

  try {
    const result = await runExtraction(content, getLLM(), "live");
    return { ok: true, result };
  } catch (err) {
    logger.error({ err, fileType: file.type }, "upload extraction failed");
    return { ok: false, error: friendly(err) };
  }
}

function friendly(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err);
  return `Extraction failed: ${message}`;
}
