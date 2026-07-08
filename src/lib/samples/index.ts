import type { RawExtraction } from "@/lib/extraction/schema";

// Synthetic lab reports - NO real people, NO real PHI. Each sample carries the rendered
// document text (shown as the "uploaded" report, and sent to the real model in live mode)
// plus the canned extraction the model would return in MOCK mode. The canned extraction
// is deliberately scripted to exercise every path of the trust layer.
export interface Sample {
  id: string;
  title: string;
  blurb: string;
  documentText: string;
  canned: RawExtraction;
}

export const SAMPLES: Sample[] = [
  {
    id: "clean",
    title: "Clean panel",
    blurb: "A tidy, legible report. Everything should sail through and reach the chart.",
    documentText: [
      "NORTHSIDE CLINICAL LABORATORY",
      "Patient: [synthetic sample - not a real person]",
      "Collected: 2026-02-14    Fasting: Yes",
      "",
      "TEST                      RESULT   UNITS    REFERENCE",
      "Total Cholesterol         182      mg/dL    <200",
      "HDL Cholesterol           61       mg/dL    >40",
      "LDL Cholesterol (calc)    98       mg/dL    <100",
      "Triglycerides             110      mg/dL    <150",
      "Glucose, Fasting          88       mg/dL    70-99",
      "Hemoglobin A1c            5.3      %        <5.7",
    ].join("\n"),
    canned: {
      documentReadable: true,
      notes: null,
      markers: [
        { name: "Total Cholesterol", valueText: "182", value: 182, unit: "mg/dL", referenceRangeText: "<200", confidence: 0.98, sourceSnippet: "Total Cholesterol         182      mg/dL    <200" },
        { name: "HDL Cholesterol", valueText: "61", value: 61, unit: "mg/dL", referenceRangeText: ">40", confidence: 0.97, sourceSnippet: "HDL Cholesterol           61       mg/dL    >40" },
        { name: "LDL Cholesterol (calc)", valueText: "98", value: 98, unit: "mg/dL", referenceRangeText: "<100", confidence: 0.96, sourceSnippet: "LDL Cholesterol (calc)    98       mg/dL    <100" },
        { name: "Triglycerides", valueText: "110", value: 110, unit: "mg/dL", referenceRangeText: "<150", confidence: 0.97, sourceSnippet: "Triglycerides             110      mg/dL    <150" },
        { name: "Glucose, Fasting", valueText: "88", value: 88, unit: "mg/dL", referenceRangeText: "70-99", confidence: 0.98, sourceSnippet: "Glucose, Fasting          88       mg/dL    70-99" },
        { name: "Hemoglobin A1c", valueText: "5.3", value: 5.3, unit: "%", referenceRangeText: "<5.7", confidence: 0.96, sourceSnippet: "Hemoglobin A1c            5.3      %        <5.7" },
      ],
    },
  },
  {
    id: "borderline",
    title: "Borderline confidence",
    blurb: "Legible, but a couple of rows the model is unsure about, and one value off the chart's window. These should hold for review, not auto-post.",
    documentText: [
      "MERIDIAN LABS - LIPID & INFLAMMATION PANEL",
      "Patient: [synthetic sample]    Collected: 2026-05-02",
      "",
      "Total Cholesterol .......... 214 mg/dL   (ref <200)",
      "LDL Cholesterol ............ 141 mg/dL   (ref <100)   [faint print]",
      "HDL Cholesterol ............ 44 mg/dL    (ref >40)",
      "hs-CRP ..................... 2.1 mg/L    (ref <1.0)   [smudged]",
      "Ferritin ................... 320 ng/mL   (ref 30-300)",
    ].join("\n"),
    canned: {
      documentReadable: true,
      notes: "Two rows had faint or smudged print.",
      markers: [
        { name: "Total Cholesterol", valueText: "214", value: 214, unit: "mg/dL", referenceRangeText: "<200", confidence: 0.96, sourceSnippet: "Total Cholesterol .......... 214 mg/dL   (ref <200)" },
        { name: "LDL Cholesterol", valueText: "141", value: 141, unit: "mg/dL", referenceRangeText: "<100", confidence: 0.7, sourceSnippet: "LDL Cholesterol ............ 141 mg/dL   (ref <100)   [faint print]" },
        { name: "HDL Cholesterol", valueText: "44", value: 44, unit: "mg/dL", referenceRangeText: ">40", confidence: 0.94, sourceSnippet: "HDL Cholesterol ............ 44 mg/dL    (ref >40)" },
        { name: "hs-CRP", valueText: "2.1", value: 2.1, unit: "mg/L", referenceRangeText: "<1.0", confidence: 0.66, sourceSnippet: "hs-CRP ..................... 2.1 mg/L    (ref <1.0)   [smudged]" },
        { name: "Ferritin", valueText: "320", value: 320, unit: "ng/mL", referenceRangeText: "30-300", confidence: 0.93, sourceSnippet: "Ferritin ................... 320 ng/mL   (ref 30-300)" },
      ],
    },
  },
  {
    id: "messy",
    title: "Messy scan (the failure path)",
    blurb: "A crooked phone photo of a creased printout. This is where a naive pipeline quietly posts wrong numbers. Watch what gets rejected and why.",
    documentText: [
      "[ blurry phone photo of a folded lab printout ]",
      "R_pid Care Walk-in  ...  Collected 2026-06-1?",
      "",
      "Total Choleste_ol   1 8 8   mg/dL",
      "LDL Choleste_ol     ??? (crease across value)",
      "Gluc0se Fasting     9O   mg/dL   <- O not zero?",
      "HDL Cholesterol     620  mg/dL",
      "Triglycerides       (value obscured by glare)",
    ].join("\n"),
    canned: {
      documentReadable: false,
      notes: "Photo is blurry and folded; several values are partly obscured.",
      markers: [
        { name: "Total Cholesterol", valueText: "188", value: 188, unit: "mg/dL", referenceRangeText: null, confidence: 0.55, sourceSnippet: "Total Choleste_ol   1 8 8   mg/dL" },
        { name: "LDL Cholesterol", valueText: "112", value: 112, unit: "mg/dL", referenceRangeText: null, confidence: 0.41, sourceSnippet: "LDL Choleste_ol     ??? (crease across value)" },
        { name: "Glucose, Fasting", valueText: "9O", value: null, unit: "mg/dL", referenceRangeText: null, confidence: 0.6, sourceSnippet: "Gluc0se Fasting     9O   mg/dL" },
        { name: "HDL Cholesterol", valueText: "620", value: 620, unit: "mg/dL", referenceRangeText: null, confidence: 0.82, sourceSnippet: "HDL Cholesterol     620  mg/dL" },
        { name: "Triglycerides", valueText: "168", value: 168, unit: "mg/dL", referenceRangeText: null, confidence: 0.88, sourceSnippet: "Triglycerides       (value obscured by glare)" },
      ],
    },
  },
  {
    id: "units",
    title: "European units + a decimal slip",
    blurb: "Values in mmol/L, an unrecognized marker, and a dropped decimal point the model reads with high confidence. Unit-normalization and sanity checks earn their keep here.",
    documentText: [
      "EUROLAB MEDIZINISCHES LABOR",
      "Probe: [synthetic]    Datum: 2026-04-09",
      "",
      "Gesamtcholesterin   5.2  mmol/L",
      "LDL-Cholesterin     3.1  mmol/L",
      "HDL-Cholesterin     1.4  mmol/L",
      "Triglyceride        1.7  mmol/L",
      "Glukose (nuchtern)  5.4  mmol/L",
      "Vitamin D           72   nmol/L",
      "Magnesium           0.85 mmol/L",
    ].join("\n"),
    canned: {
      documentReadable: true,
      notes: null,
      markers: [
        { name: "Total Cholesterol", valueText: "5.2", value: 5.2, unit: "mmol/L", referenceRangeText: null, confidence: 0.95, sourceSnippet: "Gesamtcholesterin   5.2  mmol/L" },
        // Decimal point dropped: the model confidently reads 3.1 as 31. Its own snippet
        // reflects the misread, so this is NOT a traceability miss - the physiological
        // sanity check is what has to catch it.
        { name: "LDL Cholesterol", valueText: "31", value: 31, unit: "mmol/L", referenceRangeText: null, confidence: 0.95, sourceSnippet: "LDL-Cholesterin     31  mmol/L" },
        { name: "HDL Cholesterol", valueText: "1.4", value: 1.4, unit: "mmol/L", referenceRangeText: null, confidence: 0.93, sourceSnippet: "HDL-Cholesterin     1.4  mmol/L" },
        { name: "Triglycerides", valueText: "1.7", value: 1.7, unit: "mmol/L", referenceRangeText: null, confidence: 0.92, sourceSnippet: "Triglyceride        1.7  mmol/L" },
        { name: "Glukose (nuchtern)", valueText: "5.4", value: 5.4, unit: "mmol/L", referenceRangeText: null, confidence: 0.95, sourceSnippet: "Glukose (nuchtern)  5.4  mmol/L" },
        { name: "Vitamin D", valueText: "72", value: 72, unit: "nmol/L", referenceRangeText: null, confidence: 0.9, sourceSnippet: "Vitamin D           72   nmol/L" },
        { name: "Magnesium", valueText: "0.85", value: 0.85, unit: "mmol/L", referenceRangeText: null, confidence: 0.9, sourceSnippet: "Magnesium           0.85 mmol/L" },
      ],
    },
  },
];

export function getSample(id: string): Sample | undefined {
  return SAMPLES.find((s) => s.id === id);
}
