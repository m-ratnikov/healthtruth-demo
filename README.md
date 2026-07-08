# Lab Extraction Trust Layer

A demonstration of a reliability architecture for AI-extracted lab results. The premise:

> **A bad extraction never reaches a chart.**

An AI model reading a lab PDF or photo will be wrong sometimes - a smudged digit, a dropped
decimal, a value it invents with full confidence. This shows the architecture that catches
those before they become a number on a patient's health chart.

Upload a lab report (PDF or photo), or pick a built-in synthetic sample, and every extracted
value is validated, routed by confidence, and either charted, held for human review, or
rejected - with the reason shown for each. Nothing is ever silently dropped.

## How it works

The model does the reading; the pipeline decides what to trust.

```mermaid
flowchart TD
  U["Upload PDF or photo<br/>(or pick a synthetic sample)"] --> X["Extract<br/>Claude vision + structured output"]
  X -->|"each value: number, unit,<br/>confidence, source snippet"| VAL["Validate"]
  VAL --> N["Unit-normalize<br/>to canonical units"]
  VAL --> S["Physiological<br/>sanity check"]
  VAL --> T["Traceability:<br/>is the value in its snippet?"]
  N --> R{"Confidence<br/>routing"}
  S --> R
  T --> R
  R -->|"clean and confidence at least 0.85"| A["Accepted"]
  R -->|"mid confidence or soft warning"| H["Held for review"]
  R -->|"confidence under 0.5 or a hard failure"| J["Rejected"]
  A --> CH["Five-band chart"]
  H --> Q["Review queue<br/>(never charted)"]
  J --> Q
```

Every value comes back from the model **with its own confidence and the exact source text it
was read from**, so each number can be checked against the page instead of merely trusted:

- **Unit-normalize** - convert mmol/L, nmol/L, etc. to a canonical unit; an unrecognized unit
  is flagged, never guessed.
- **Sanity check** - a physiologically impossible value (or one off by an order of magnitude,
  e.g. a dropped decimal) is rejected, not charted.
- **Traceability** - a confident but ungrounded value that does not appear in its own cited
  snippet is rejected. This is the "looks right but is not real" catch.
- **Confidence routing** - clean and high-confidence auto-accepts; below the floor or any hard
  failure is rejected; everything in between is held for a human.

The one dial that matters lives in `src/lib/extraction/route.ts` (`CONF_ACCEPT`, `CONF_REJECT`):
too loose and bad data gets through, too tight and reviewers drown. It is a named constant
precisely so it can be tuned against real failure cases.

## Architecture

```mermaid
flowchart LR
  subgraph UI
    P["page.tsx<br/>(server component)"] --> TL["TrustLayer<br/>(client component)"]
  end
  TL -->|"server action"| ACT["actions.ts<br/>upload / sample"]
  ACT --> PIPE["extraction/pipeline"]
  ACT --> SMP["synthetic samples"]
  PIPE --> PORT["LLMProvider port"]
  PORT --> ANT["Anthropic adapter<br/>(live: real Claude call)"]
  PORT --> FAKE["Fake adapter<br/>(mock: canned output)"]
  PIPE --> VLD["validate + route<br/>(the trust layer)"]
  VLD --> REF["marker reference catalog<br/>units, sanity ranges, bands"]
```

All model access goes through one provider-neutral `LLMProvider` port. The live Anthropic
adapter uses native Structured Outputs and validates the response against a Zod schema at the
boundary; the fake adapter returns canned output for offline/mock runs. Swapping or adding a
provider never changes a call site.

### Mock mode vs live mode (the honest core)

- **No `ANTHROPIC_API_KEY` = mock mode.** The extraction *model* is stubbed per sample, but the
  trust layer (validation, sanity, traceability, routing) runs for real. Only the model call is
  faked - never the layer that catches its mistakes.
- **With a key = live mode.** Sample documents and uploaded PDFs/photos are extracted by Claude
  for real, then run through the exact same trust layer. Claude reads PDFs and photos natively -
  no OCR or PDF-parsing plumbing.

Run mock mode to see the whole architecture with zero setup.

## Run it

```bash
npm install
npm run dev            # http://localhost:3000  (mock mode, no key needed)
```

Live mode (real extraction from uploaded files):

```bash
cp .env.example .env.local
# set ANTHROPIC_API_KEY in .env.local
npm run dev
```

Quality gates:

```bash
npm run verify        # typecheck + lint + format check + build
```

## What this demo is, honestly

- The five bands (Optimal / Good / Fair / Improve / Focus) are **illustrative**, not a proprietary
  clinical standard. This proves the reliability architecture, not the ranges. Swapping in a real
  reference standard is a data change in `src/lib/markers/reference.ts`, not an architecture change.
- All sample reports are **synthetic**. No real people, no PHI. Uploads are not retained.
- Scope is the trust layer only. Cross-date history, trend charts, and persistence are intentionally
  out of scope for this demo.
- `noindex` is set so the demo is not attached to search results.

## Stack

TypeScript, Next.js 16 (App Router, Server Components), React 19, Tailwind 4, Zod, pino,
`@anthropic-ai/sdk`.

## Layout

```
src/
  app/
    page.tsx               UI shell (server component)
    actions.ts             server action: run a sample or an uploaded file
    _components/           TrustLayer client component (upload, results board, band chart)
  lib/
    config/env.ts          Zod-parsed env (llmLive flag drives mock vs live)
    log/index.ts           pino logger
    llm/                   LLMProvider port, Anthropic adapter, fake (mock) adapter
    markers/reference.ts   marker catalog: aliases, unit conversions, sanity ranges, bands
    extraction/
      schema.ts            Zod contract the model must satisfy
      validate.ts          unit-normalize, sanity, traceability -> flags
      route.ts             confidence routing (the one tunable dial)
      pipeline.ts          extract -> validate -> route -> result
    samples/index.ts       synthetic reports + canned extractions for mock mode
  prompts/                 versioned extraction prompt
sample-pdfs/               synthetic lab reports (PDF + one photo) for testing uploads
```
