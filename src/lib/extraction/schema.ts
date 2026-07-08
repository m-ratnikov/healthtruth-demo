import { z } from "zod";

// The raw contract the extraction model must satisfy. Every value comes back WITH its
// confidence and the exact source snippet it was read from, so every number can be
// checked against the page instead of just trusted. This is the whole point: the model
// is assumed to be wrong sometimes, so it must expose what it saw.
export const RawMarkerSchema = z.object({
  name: z.string().describe("Marker name exactly as printed on the report"),
  valueText: z.string().describe("The value exactly as printed, e.g. '182' or '5.4'"),
  value: z
    .number()
    .nullable()
    .describe("The numeric value parsed from valueText, or null if not a plain number"),
  unit: z.string().describe("Unit exactly as printed, e.g. 'mg/dL'. Empty string if none shown"),
  referenceRangeText: z
    .string()
    .nullable()
    .describe("The lab's own reference range as printed, or null if not shown"),
  confidence: z
    .number()
    .min(0)
    .max(1)
    .describe("0-1 confidence this row was read correctly. Be honest; low if unsure"),
  sourceSnippet: z
    .string()
    .describe("The exact line/text from the document this marker was read from"),
});

export type RawMarker = z.infer<typeof RawMarkerSchema>;

export const RawExtractionSchema = z.object({
  documentReadable: z
    .boolean()
    .describe("False if the page is too blurry/garbled to read reliably"),
  markers: z.array(RawMarkerSchema),
  notes: z.string().nullable().describe("Anything that limited the read, or null"),
});

export type RawExtraction = z.infer<typeof RawExtractionSchema>;
