import type { Prompt } from "@/lib/llm/provider";

// Versioned prompt (name + version recorded with every result for traceability). Bump
// the version and add a new file when the prompt text changes materially.
export const labExtractionPrompt: Prompt = {
  name: "lab_extraction",
  version: "1",
  system: [
    "You extract lab-test results from a document (PDF or photo of a lab report).",
    "",
    "Rules:",
    "- Return one entry per test marker you can see.",
    "- Copy the value and unit EXACTLY as printed. Do not convert units.",
    "- For each marker, include the exact source text you read it from in sourceSnippet.",
    "- Give an honest confidence 0-1 for each row. If a digit is smudged, a decimal point",
    "  is unclear, or a value looks cut off, lower the confidence - do not guess high.",
    "- If the whole page is too blurry or garbled to read reliably, set documentReadable",
    "  to false and return whatever partial markers you can, each with low confidence.",
    "- Never invent a marker or a value that is not visible in the document.",
  ].join("\n"),
};
