import type { ValidatedMarker } from "@/lib/extraction/validate";

// The confidence-routing thresholds. These are the one dial that matters: too loose and
// bad data gets through; too tight and people drown in manual review. They are named
// constants precisely so they can be tuned against real failure cases.
export const CONF_ACCEPT = 0.85; // at/above this AND clean -> auto-accept
export const CONF_REJECT = 0.5; // below this -> rejected regardless

export type Routing = "accepted" | "review" | "rejected";

export interface RoutingDecision {
  routing: Routing;
  reason: string;
}

// Route a validated marker by combining hard validation outcomes with the model's own
// confidence. Order matters: any hard failure rejects; then low confidence rejects; then
// any soft warning OR mid confidence holds for review; only clean + high confidence
// auto-accepts and reaches a chart.
export function routeMarker(v: ValidatedMarker): RoutingDecision {
  const fail = v.flags.find((f) => f.severity === "fail");
  if (fail) return { routing: "rejected", reason: fail.message };

  const confidence = v.raw.confidence;
  if (confidence < CONF_REJECT) {
    return {
      routing: "rejected",
      reason: `Extractor confidence ${confidence.toFixed(2)} below reject threshold ${CONF_REJECT}`,
    };
  }

  const warn = v.flags.find((f) => f.severity === "warn");
  if (warn) return { routing: "review", reason: warn.message };

  if (confidence < CONF_ACCEPT) {
    return {
      routing: "review",
      reason: `Extractor confidence ${confidence.toFixed(2)} below auto-accept threshold ${CONF_ACCEPT}`,
    };
  }

  return { routing: "accepted", reason: `Clean and high confidence (${confidence.toFixed(2)})` };
}
