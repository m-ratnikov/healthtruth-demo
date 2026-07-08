import "server-only";
import { getConfig } from "@/lib/config/env";
import { labExtractionPrompt } from "@/prompts/lab_extraction_v1";
import type { ContentBlock, LLMProvider } from "@/lib/llm/provider";
import { RawExtractionSchema } from "@/lib/extraction/schema";
import { type ValidationFlag, validateMarker } from "@/lib/extraction/validate";
import { type Routing, routeMarker } from "@/lib/extraction/route";
import type { Band } from "@/lib/markers/reference";

const MAX_TOKENS = 4096;

// Fully serializable (crosses the server-action boundary to a client component), so it
// carries plain data - the matched marker's key/name/bands, not the MarkerRef (which
// holds unit-conversion functions).
export interface ProcessedMarker {
  name: string;
  valueText: string;
  unit: string;
  referenceRangeText: string | null;
  confidence: number;
  sourceSnippet: string;
  markerKey: string | null;
  displayName: string | null;
  canonicalValue: number | null;
  canonicalUnit: string | null;
  band: Band | null;
  bands: Band[] | null;
  sanityMin: number | null;
  sanityMax: number | null;
  flags: ValidationFlag[];
  routing: Routing;
  routingReason: string;
}

export interface ExtractionResult {
  mode: "live" | "mock";
  provider: string;
  model: string;
  promptVersion: string;
  documentReadable: boolean;
  notes: string | null;
  markers: ProcessedMarker[];
  summary: { accepted: number; review: number; rejected: number; total: number };
}

// The pipeline: extract with the model (real or mock), then run EVERY marker through the
// same trust layer - validate, then route by confidence. The trust layer is identical
// whether the model call was live or mocked; only the extraction step differs. That is
// the honest core of the demo.
export async function runExtraction(
  content: ContentBlock[],
  llm: LLMProvider,
  mode: "live" | "mock",
): Promise<ExtractionResult> {
  const res = await llm.complete({
    prompt: labExtractionPrompt,
    content,
    schema: RawExtractionSchema,
    model: getConfig().anthropicModel,
    maxTokens: MAX_TOKENS,
  });

  const raw = res.data;
  const markers: ProcessedMarker[] = raw.markers.map((m) => {
    const validated = validateMarker(m, raw.documentReadable);
    const decision = routeMarker(validated);
    return {
      name: m.name,
      valueText: m.valueText,
      unit: m.unit,
      referenceRangeText: m.referenceRangeText,
      confidence: m.confidence,
      sourceSnippet: m.sourceSnippet,
      markerKey: validated.matched?.key ?? null,
      displayName: validated.matched?.displayName ?? null,
      canonicalValue: validated.canonicalValue,
      canonicalUnit: validated.canonicalUnit,
      band: validated.band,
      bands: validated.matched?.bands ?? null,
      sanityMin: validated.matched?.sanityMin ?? null,
      sanityMax: validated.matched?.sanityMax ?? null,
      flags: validated.flags,
      routing: decision.routing,
      routingReason: decision.reason,
    };
  });

  const summary = {
    accepted: markers.filter((m) => m.routing === "accepted").length,
    review: markers.filter((m) => m.routing === "review").length,
    rejected: markers.filter((m) => m.routing === "rejected").length,
    total: markers.length,
  };

  return {
    mode,
    provider: res.provider,
    model: res.model,
    promptVersion: res.promptVersion,
    documentReadable: raw.documentReadable,
    notes: raw.notes,
    markers,
    summary,
  };
}
