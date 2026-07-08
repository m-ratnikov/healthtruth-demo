import {
  type Band,
  type MarkerRef,
  matchMarker,
  placeInBand,
  toCanonical,
} from "@/lib/markers/reference";
import type { RawMarker } from "@/lib/extraction/schema";

// A validation flag. A `fail` means the value must never be charted; a `warn` means it
// must not be auto-accepted (it goes to human review).
export type FlagSeverity = "warn" | "fail";
export interface ValidationFlag {
  severity: FlagSeverity;
  message: string;
}

export interface ValidatedMarker {
  raw: RawMarker;
  matched: MarkerRef | null;
  canonicalValue: number | null;
  canonicalUnit: string | null;
  band: Band | null;
  flags: ValidationFlag[];
}

// Is the printed value actually present in the text the model says it read it from? This
// is the "looks right but isn't grounded" catch: a confident-but-invented number will not
// trace back to its own source snippet.
function isTraceable(valueText: string, snippet: string): boolean {
  const needle = valueText.replace(/\s+/g, "").toLowerCase();
  const hay = snippet.replace(/\s+/g, "").toLowerCase();
  return needle.length > 0 && hay.includes(needle);
}

export function validateMarker(raw: RawMarker, documentReadable: boolean): ValidatedMarker {
  const flags: ValidationFlag[] = [];
  const matched = matchMarker(raw.name);

  if (!documentReadable) {
    flags.push({ severity: "warn", message: "Page flagged as hard to read by the extractor" });
  }

  // Traceability first - it applies whether or not the marker is in our reference set.
  if (!isTraceable(raw.valueText, raw.sourceSnippet)) {
    flags.push({
      severity: "fail",
      message: "Value not found in the cited source text (not traceable)",
    });
  }

  // No parseable number -> nothing safe to chart.
  if (raw.value === null) {
    flags.push({ severity: "fail", message: "No numeric value could be parsed" });
    return { raw, matched: matched ?? null, canonicalValue: null, canonicalUnit: null, band: null, flags };
  }

  if (!matched) {
    flags.push({
      severity: "warn",
      message: "Unrecognized marker (not in the reference set) - cannot range-check",
    });
    return { raw, matched: null, canonicalValue: null, canonicalUnit: null, band: null, flags };
  }

  // Unit normalization.
  const canonicalValue = toCanonical(matched, raw.value, raw.unit);
  if (canonicalValue === null) {
    flags.push({
      severity: "warn",
      message: `Unrecognized unit "${raw.unit || "(none)"}" for ${matched.displayName} - cannot range-check`,
    });
    return { raw, matched, canonicalValue: null, canonicalUnit: null, band: null, flags };
  }

  // Physiological sanity: an impossible value (or off by an order of magnitude) is rejected.
  if (canonicalValue < matched.sanityMin || canonicalValue > matched.sanityMax) {
    flags.push({
      severity: "fail",
      message: `Value ${canonicalValue.toFixed(1)} ${matched.canonicalUnit} is outside the plausible range (${matched.sanityMin}-${matched.sanityMax})`,
    });
    return { raw, matched, canonicalValue, canonicalUnit: matched.canonicalUnit, band: null, flags };
  }

  const band = placeInBand(matched, canonicalValue);
  if (!band) {
    flags.push({
      severity: "warn",
      message: "Value is plausible but falls outside the illustrative band window",
    });
  }

  return { raw, matched, canonicalValue, canonicalUnit: matched.canonicalUnit, band, flags };
}
