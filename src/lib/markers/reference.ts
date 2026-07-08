// Reference marker catalog for the trust layer.
//
// IMPORTANT (honesty guardrail): these five-band ranges are ILLUSTRATIVE. They are NOT
// HealthTruth's proprietary optimal-health ranges. The demo proves the reliability
// architecture (validate -> sanity -> traceability -> confidence routing), not any
// clinical standard. Swapping in the real reference standard is a data change, not an
// architecture change - that is the point.

export type BandLabel = "Optimal" | "Good" | "Fair" | "Improve" | "Focus";

export interface Band {
  label: BandLabel;
  min: number; // canonical unit, inclusive
  max: number; // canonical unit, exclusive
}

export interface MarkerRef {
  key: string;
  displayName: string;
  aliases: string[]; // lowercased name variants used to match extracted text
  canonicalUnit: string;
  // Convert a value in some source unit to the canonical unit. Keys are normalized
  // unit strings (lowercased, spaces stripped, "µ" -> "u"). The canonical unit maps
  // to identity implicitly and does not need an entry.
  unitConvert: Record<string, (v: number) => number>;
  sanityMin: number; // canonical unit - values outside are physiologically implausible
  sanityMax: number;
  bands: Band[]; // display window, contiguous; a value may fall outside all bands
}

export function normalizeUnit(unit: string): string {
  return unit.trim().toLowerCase().replace(/\s+/g, "").replace(/µ/g, "u").replace(/μ/g, "u");
}

const CATALOG: MarkerRef[] = [
  {
    key: "total_cholesterol",
    displayName: "Total Cholesterol",
    aliases: [
      "total cholesterol",
      "cholesterol total",
      "cholesterol, total",
      "cholesterol",
      "gesamtcholesterin",
    ],
    canonicalUnit: "mg/dL",
    unitConvert: { "mmol/l": (v) => v * 38.67 },
    sanityMin: 50,
    sanityMax: 500,
    bands: [
      { label: "Optimal", min: 0, max: 170 },
      { label: "Good", min: 170, max: 200 },
      { label: "Fair", min: 200, max: 240 },
      { label: "Improve", min: 240, max: 280 },
      { label: "Focus", min: 280, max: 500 },
    ],
  },
  {
    key: "ldl",
    displayName: "LDL Cholesterol",
    aliases: ["ldl", "ldl cholesterol", "ldl-c", "ldl calc", "ldl (calculated)", "ldl-cholesterin"],
    canonicalUnit: "mg/dL",
    unitConvert: { "mmol/l": (v) => v * 38.67 },
    sanityMin: 10,
    sanityMax: 400,
    bands: [
      { label: "Optimal", min: 0, max: 70 },
      { label: "Good", min: 70, max: 100 },
      { label: "Fair", min: 100, max: 130 },
      { label: "Improve", min: 130, max: 160 },
      { label: "Focus", min: 160, max: 400 },
    ],
  },
  {
    key: "hdl",
    displayName: "HDL Cholesterol",
    aliases: ["hdl", "hdl cholesterol", "hdl-c", "hdl-cholesterin"],
    canonicalUnit: "mg/dL",
    unitConvert: { "mmol/l": (v) => v * 38.67 },
    sanityMin: 5,
    sanityMax: 150,
    bands: [
      { label: "Optimal", min: 80, max: 150 },
      { label: "Good", min: 60, max: 80 },
      { label: "Fair", min: 50, max: 60 },
      { label: "Improve", min: 40, max: 50 },
      { label: "Focus", min: 0, max: 40 },
    ],
  },
  {
    key: "triglycerides",
    displayName: "Triglycerides",
    aliases: ["triglycerides", "trigs", "tg", "triglyceride"],
    canonicalUnit: "mg/dL",
    unitConvert: { "mmol/l": (v) => v * 88.57 },
    sanityMin: 20,
    sanityMax: 1500,
    bands: [
      { label: "Optimal", min: 0, max: 90 },
      { label: "Good", min: 90, max: 150 },
      { label: "Fair", min: 150, max: 200 },
      { label: "Improve", min: 200, max: 500 },
      { label: "Focus", min: 500, max: 1500 },
    ],
  },
  {
    key: "glucose_fasting",
    displayName: "Fasting Glucose",
    aliases: [
      "glucose",
      "fasting glucose",
      "glucose, fasting",
      "glucose fasting",
      "fbg",
      "glukose",
      "glukose (nuchtern)",
    ],
    canonicalUnit: "mg/dL",
    unitConvert: { "mmol/l": (v) => v * 18.0182 },
    sanityMin: 30,
    sanityMax: 600,
    bands: [
      { label: "Optimal", min: 70, max: 90 },
      { label: "Good", min: 90, max: 100 },
      { label: "Fair", min: 100, max: 110 },
      { label: "Improve", min: 110, max: 126 },
      { label: "Focus", min: 126, max: 600 },
    ],
  },
  {
    key: "hba1c",
    displayName: "HbA1c",
    aliases: ["hba1c", "a1c", "hemoglobin a1c", "glycated hemoglobin", "hba1c (%)"],
    canonicalUnit: "%",
    unitConvert: { "mmol/mol": (v) => v / 10.929 + 2.15 },
    sanityMin: 3,
    sanityMax: 20,
    bands: [
      { label: "Optimal", min: 4, max: 5.4 },
      { label: "Good", min: 5.4, max: 5.7 },
      { label: "Fair", min: 5.7, max: 6.0 },
      { label: "Improve", min: 6.0, max: 6.5 },
      { label: "Focus", min: 6.5, max: 14 },
    ],
  },
  {
    key: "vitamin_d",
    displayName: "Vitamin D, 25-OH",
    aliases: ["vitamin d", "25-oh vitamin d", "25-hydroxyvitamin d", "vitamin d, 25-oh", "vit d"],
    canonicalUnit: "ng/mL",
    unitConvert: { "nmol/l": (v) => v / 2.496 },
    sanityMin: 3,
    sanityMax: 150,
    bands: [
      { label: "Optimal", min: 60, max: 100 },
      { label: "Good", min: 40, max: 60 },
      { label: "Fair", min: 30, max: 40 },
      { label: "Improve", min: 20, max: 30 },
      { label: "Focus", min: 0, max: 20 },
    ],
  },
  {
    key: "hs_crp",
    displayName: "hs-CRP",
    aliases: ["hs-crp", "hscrp", "high-sensitivity crp", "c-reactive protein", "crp"],
    canonicalUnit: "mg/L",
    unitConvert: { "mg/dl": (v) => v * 10 },
    sanityMin: 0,
    sanityMax: 50,
    bands: [
      { label: "Optimal", min: 0, max: 0.5 },
      { label: "Good", min: 0.5, max: 1 },
      { label: "Fair", min: 1, max: 3 },
      { label: "Improve", min: 3, max: 10 },
      { label: "Focus", min: 10, max: 50 },
    ],
  },
  {
    key: "tsh",
    displayName: "TSH",
    aliases: ["tsh", "thyroid stimulating hormone", "thyrotropin"],
    canonicalUnit: "mIU/L",
    unitConvert: { "uiu/ml": (v) => v, "miu/l": (v) => v },
    sanityMin: 0.01,
    sanityMax: 100,
    bands: [
      { label: "Optimal", min: 0.5, max: 2.5 },
      { label: "Good", min: 2.5, max: 3.5 },
      { label: "Fair", min: 3.5, max: 4.5 },
      { label: "Improve", min: 4.5, max: 6 },
      { label: "Focus", min: 6, max: 100 },
    ],
  },
  {
    key: "ferritin",
    displayName: "Ferritin",
    aliases: ["ferritin"],
    canonicalUnit: "ng/mL",
    unitConvert: { "ug/l": (v) => v, "mcg/l": (v) => v },
    sanityMin: 1,
    sanityMax: 2000,
    bands: [
      { label: "Optimal", min: 100, max: 300 },
      { label: "Good", min: 50, max: 100 },
      { label: "Fair", min: 30, max: 50 },
      { label: "Improve", min: 15, max: 30 },
      { label: "Focus", min: 0, max: 15 },
    ],
  },
];

const BY_ALIAS = new Map<string, MarkerRef>();
for (const m of CATALOG) {
  for (const a of m.aliases) BY_ALIAS.set(a.toLowerCase(), m);
}

// Match an extracted marker name to the catalog. Exact alias first, then a loose
// contains-match. The loose pass scores every candidate by the length of the alias
// that matched and returns the LONGEST — so "LDL Cholesterol (calculated)" resolves to
// LDL (via the 15-char "ldl cholesterol") and not to Total Cholesterol (via the generic
// 11-char "cholesterol"). Longest-alias-wins avoids a broad alias hijacking a specific one.
export function matchMarker(name: string): MarkerRef | undefined {
  const n = name.trim().toLowerCase();
  const exact = BY_ALIAS.get(n);
  if (exact) return exact;

  let best: MarkerRef | undefined;
  let bestScore = 0;
  for (const [alias, ref] of BY_ALIAS) {
    let score = 0;
    if (n.includes(alias)) score = alias.length;
    else if (alias.includes(n)) score = n.length;
    if (score > bestScore) {
      bestScore = score;
      best = ref;
    }
  }
  return best;
}

// Convert a value from a source unit to the marker's canonical unit. Returns null when
// the unit is not recognized for this marker (a validation flag, not a silent guess).
export function toCanonical(ref: MarkerRef, value: number, unit: string): number | null {
  const u = normalizeUnit(unit);
  if (u === normalizeUnit(ref.canonicalUnit)) return value;
  const conv = ref.unitConvert[u];
  return conv ? conv(value) : null;
}

// Place a canonical value into its illustrative band, or null if outside the window.
export function placeInBand(ref: MarkerRef, canonicalValue: number): Band | null {
  return ref.bands.find((b) => canonicalValue >= b.min && canonicalValue < b.max) ?? null;
}

export function allMarkers(): MarkerRef[] {
  return CATALOG;
}
